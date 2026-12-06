import os
import copy
import json
import time
import tempfile
import threading
from typing import Any, Callable, Dict, List, Optional
from datetime import datetime, timezone

if os.name == "posix":
    import fcntl
else:
    import msvcrt

INITIAL_SEED_DATA = {
    "vehicles": [
        {
            "id": "VEH-001",
            "model_name": "Yamaha NMAX 155",
            "category": "Motor",
            "plate_number": "R 1234 AB",
            "daily_rate": 120000,
            "status": "Available",
            "seats": 2,
            "transmission": "Matic",
            "image_url": "/vehicles/yamaha-nmax.png",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "VEH-002",
            "model_name": "Honda Vario 160",
            "category": "Motor",
            "plate_number": "R 5678 CD",
            "daily_rate": 100000,
            "status": "Available",
            "seats": 2,
            "transmission": "Matic",
            "image_url": "/vehicles/honda-vario.png",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "VEH-003",
            "model_name": "Honda BeAT Deluxe",
            "category": "Motor",
            "plate_number": "R 9012 EF",
            "daily_rate": 80000,
            "status": "Available",
            "seats": 2,
            "transmission": "Matic",
            "image_url": "/vehicles/honda-beat.png",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "VEH-004",
            "model_name": "Toyota Avanza 1.5G",
            "category": "Mobil",
            "plate_number": "B 1122 XYZ",
            "daily_rate": 350000,
            "status": "Available",
            "seats": 7,
            "transmission": "Manual",
            "image_url": "/vehicles/toyota-avanza.png",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "VEH-005",
            "model_name": "Mitsubishi Xpander Ultimate",
            "category": "Mobil",
            "plate_number": "B 3344 JKL",
            "daily_rate": 450000,
            "status": "Available",
            "seats": 7,
            "transmission": "Matic",
            "image_url": "/vehicles/mitsubishi-xpander.png",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ],
    "customers": [
        {
            "id": "CUST-001",
            "name": "Andi Pratama",
            "phone": "081234567801",
            "license_number": "SIM-C-010293",
            "status": "Active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "CUST-002",
            "name": "Siti Rahmawati",
            "phone": "081398765402",
            "license_number": "SIM-A-029384",
            "status": "Active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "CUST-003",
            "name": "Dimas Saputra",
            "phone": "085611223303",
            "license_number": "SIM-C-038475",
            "status": "Blacklisted",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ],
    "rentals": [],
    "users": [
        {
            "id": "USER-001",
            "email": "admin@motorent.cloud",
            "password_hash": "2882f7a33fc6ec8e1bef58b6e2c0cd5f$f89c2d3cd2e26243ae64ebb7627defa629c588fc36c5fb80bc3b17ef3d7640d3",
            "name": "Super Admin MotoRent",
            "role": "admin",
            "customer_id": None,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "USER-002",
            "email": "andi@motorent.cloud",
            "password_hash": "bc1dba42e8c50302b17bc03f08ae7606$346babb99b4e3103c202d21ea629a53e056680d97c1b8a0dd746496332340c15",
            "name": "Andi Pratama",
            "role": "customer",
            "customer_id": "CUST-001",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
}


class _CrossProcessRLock:
    """
    Reentrant lock combining an in-process threading.RLock with an OS-level
    file lock so multiple backend containers sharing a mounted data volume
    serialize reads/writes and sync from disk upon acquiring the outer lock.
    """

    def __init__(self, lock_path: str, on_acquire: Optional[Callable[[], None]] = None):
        self._lock_path = lock_path
        self._on_acquire = on_acquire
        self._thread_lock = threading.RLock()
        self._local = threading.local()
        self._lock_fd: Optional[int] = None

    def _acquire_file_lock(self) -> int:
        os.makedirs(os.path.dirname(os.path.abspath(self._lock_path)), exist_ok=True)
        fd = os.open(self._lock_path, os.O_CREAT | os.O_RDWR, 0o666)
        try:
            if os.name == "posix":
                fcntl.flock(fd, fcntl.LOCK_EX)
            else:
                if os.fstat(fd).st_size == 0:
                    os.write(fd, b"\0")
                deadline = time.monotonic() + 10.0
                while True:
                    try:
                        os.lseek(fd, 0, os.SEEK_SET)
                        msvcrt.locking(fd, msvcrt.LK_NBLCK, 1)
                        break
                    except OSError:
                        if time.monotonic() >= deadline:
                            raise
                        time.sleep(0.005)
            return fd
        except Exception:
            os.close(fd)
            raise

    def _release_file_lock(self, fd: int) -> None:
        try:
            if os.name == "posix":
                fcntl.flock(fd, fcntl.LOCK_UN)
            else:
                os.lseek(fd, 0, os.SEEK_SET)
                msvcrt.locking(fd, msvcrt.LK_UNLCK, 1)
        finally:
            os.close(fd)

    def acquire(self) -> bool:
        self._thread_lock.acquire()
        depth = getattr(self._local, "depth", 0)
        if depth == 0:
            try:
                self._lock_fd = self._acquire_file_lock()
                if self._on_acquire is not None:
                    self._on_acquire()
            except Exception:
                if self._lock_fd is not None:
                    fd = self._lock_fd
                    self._lock_fd = None
                    self._release_file_lock(fd)
                self._thread_lock.release()
                raise
        self._local.depth = depth + 1
        return True

    def release(self) -> None:
        depth = getattr(self._local, "depth", 0) - 1
        self._local.depth = max(0, depth)
        try:
            if self._local.depth == 0 and self._lock_fd is not None:
                fd = self._lock_fd
                self._lock_fd = None
                self._release_file_lock(fd)
        finally:
            self._thread_lock.release()

    def __enter__(self) -> "_CrossProcessRLock":
        self.acquire()
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self.release()


class JsonStore:
    """
    Thread-safe and multi-process synchronized in-memory store backed by
    atomic local JSON file persistence.
    Complies with the course constraint of 'no external database'.
    """
    def __init__(self, file_path: Optional[str] = None):
        if file_path is None:
            env_path = os.getenv("DATA_STORE_PATH")
            if env_path:
                file_path = env_path
            elif os.getenv("VERCEL"):
                file_path = "/tmp/motorent-store.json"
            else:
                base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
                file_path = os.path.join(base_dir, "data", "store.json")

        self.file_path = file_path
        self._last_raw: Optional[bytes] = None
        self._data: Dict[str, List[Dict[str, Any]]] = {}
        self._lock = _CrossProcessRLock(
            lock_path=f"{file_path}.lock",
            on_acquire=self._sync_from_disk_unlocked,
        )
        self._load_or_initialize()

    def _sync_from_disk_unlocked(self) -> None:
        if not os.path.exists(self.file_path):
            return
        try:
            with open(self.file_path, "rb") as f:
                raw = f.read()
            if raw != self._last_raw:
                loaded = json.loads(raw.decode("utf-8"))
                if isinstance(loaded, dict):
                    self._data = loaded
                    self._last_raw = raw
        except Exception:
            # Keep current in-memory snapshot if another writer left partial/corrupt bytes
            pass

    def _load_or_initialize(self) -> None:
        with self._lock:
            if self._last_raw is not None:
                return

            # Initialize with fresh seed data when store file does not exist or is unreadable
            self._data = copy.deepcopy(INITIAL_SEED_DATA)
            self._persist_unlocked()

    def _persist_unlocked(self) -> None:
        parent_dir = os.path.dirname(os.path.abspath(self.file_path))
        os.makedirs(parent_dir, exist_ok=True)
        raw_bytes = json.dumps(self._data, indent=2, ensure_ascii=False).encode("utf-8")

        # Unique temporary file per write avoids collisions across containers/threads
        tmp_path: Optional[str] = None
        try:
            with tempfile.NamedTemporaryFile(
                mode="wb",
                dir=parent_dir,
                prefix=".store_",
                suffix=".tmp",
                delete=False,
            ) as tmp_file:
                tmp_path = tmp_file.name
                tmp_file.write(raw_bytes)
                tmp_file.flush()
            os.replace(tmp_path, self.file_path)
            self._last_raw = raw_bytes
        except Exception:
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.unlink(tmp_path)
                except OSError:
                    pass
            raise

    def get_all(self, collection: str) -> List[Dict[str, Any]]:
        with self._lock:
            return copy.deepcopy(self._data.get(collection, []))

    def get_by_id(self, collection: str, item_id: str) -> Optional[Dict[str, Any]]:
        with self._lock:
            items = self._data.get(collection, [])
            for item in items:
                if item.get("id") == item_id:
                    return copy.deepcopy(item)
            return None

    def insert(self, collection: str, item: Dict[str, Any]) -> Dict[str, Any]:
        with self._lock:
            if collection not in self._data:
                self._data[collection] = []

            item_copy = copy.deepcopy(item)
            if "created_at" not in item_copy:
                item_copy["created_at"] = datetime.now(timezone.utc).isoformat()

            self._data[collection].append(item_copy)
            self._persist_unlocked()
            return copy.deepcopy(item_copy)

    def update(self, collection: str, item_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        with self._lock:
            items = self._data.get(collection, [])
            for i, item in enumerate(items):
                if item.get("id") == item_id:
                    items[i].update(updates)
                    self._persist_unlocked()
                    return copy.deepcopy(items[i])
            return None

    def delete(self, collection: str, item_id: str) -> bool:
        with self._lock:
            items = self._data.get(collection, [])
            for i, item in enumerate(items):
                if item.get("id") == item_id:
                    del items[i]
                    self._persist_unlocked()
                    return True
            return False

    def reset_to_seed(self) -> None:
        with self._lock:
            self._data = copy.deepcopy(INITIAL_SEED_DATA)
            self._persist_unlocked()

# Global singleton instance for application use
store = JsonStore()
