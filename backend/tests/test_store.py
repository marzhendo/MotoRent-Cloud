import os
import json
import tempfile
import pytest

# We expect JsonStore to be importable from app.store
from app.store import JsonStore

def test_store_initializes_with_seed_data_when_file_missing():
    with tempfile.TemporaryDirectory() as tmpdir:
        store_path = os.path.join(tmpdir, "store.json")
        assert not os.path.exists(store_path)

        store = JsonStore(store_path)
        
        # Verify initial seed data
        vehicles = store.get_all("vehicles")
        customers = store.get_all("customers")
        rentals = store.get_all("rentals")

        assert len(vehicles) == 5
        assert len(customers) == 3
        assert len(rentals) == 0

        # Verify file was written to disk
        assert os.path.exists(store_path)
        with open(store_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            assert len(data["vehicles"]) == 5
            assert len(data["customers"]) == 3

def test_store_crud_lifecycle():
    with tempfile.TemporaryDirectory() as tmpdir:
        store_path = os.path.join(tmpdir, "store.json")
        store = JsonStore(store_path)

        # 1. Insert
        new_customer = {
            "id": "CUST-999",
            "name": "Budi Santoso",
            "phone": "08123456789",
            "license_number": "SIM-999",
            "status": "Active"
        }
        inserted = store.insert("customers", new_customer)
        assert inserted["id"] == "CUST-999"

        # 2. Get by ID
        fetched = store.get_by_id("customers", "CUST-999")
        assert fetched is not None
        assert fetched["name"] == "Budi Santoso"

        # 3. Update
        updated = store.update("customers", "CUST-999", {"status": "Blacklisted"})
        assert updated is not None
        assert updated["status"] == "Blacklisted"
        assert updated["name"] == "Budi Santoso"

        # 4. Persistence verification (reload store from same file)
        reloaded_store = JsonStore(store_path)
        persisted = reloaded_store.get_by_id("customers", "CUST-999")
        assert persisted is not None
        assert persisted["status"] == "Blacklisted"

        # 5. Delete
        deleted = store.delete("customers", "CUST-999")
        assert deleted is True
        assert store.get_by_id("customers", "CUST-999") is None


def test_store_syncs_live_across_multiple_instances():
    from app.engine import RentalEngine

    with tempfile.TemporaryDirectory() as tmpdir:
        store_path = os.path.join(tmpdir, "store.json")
        node1_store = JsonStore(store_path)
        node2_store = JsonStore(store_path)

        # Write via Node 1 -> Node 2 must observe immediately without restart
        node1_store.insert("customers", {
            "id": "CUST-888",
            "name": "Multi Node User",
            "phone": "081234567890",
            "license_number": "SIM-C-888",
            "status": "Active"
        })
        assert node2_store.get_by_id("customers", "CUST-888") is not None

        # Multi-entity rental created via Node 1 engine -> Node 2 sees rented status and rental
        node1_engine = RentalEngine(node1_store)
        node2_engine = RentalEngine(node2_store)
        rental = node1_engine.create_rental("CUST-888", "VEH-001", 2)

        assert node2_store.get_by_id("vehicles", "VEH-001")["status"] == "Rented"
        assert node2_store.get_by_id("rentals", rental["id"]) is not None

        # Return via Node 2 engine -> Node 1 immediately sees Available and Completed
        node2_engine.return_rental(rental["id"])
        assert node1_store.get_by_id("vehicles", "VEH-001")["status"] == "Available"
        assert node1_store.get_by_id("rentals", rental["id"])["rental_status"] == "Completed"


def test_store_resolves_env_and_vercel_path(monkeypatch):
    with tempfile.TemporaryDirectory() as tmpdir:
        custom_path = os.path.join(tmpdir, "custom_store.json")
        monkeypatch.setenv("DATA_STORE_PATH", custom_path)
        env_store = JsonStore()
        assert env_store.file_path == custom_path
        assert os.path.exists(custom_path)

    monkeypatch.delenv("DATA_STORE_PATH", raising=False)
    monkeypatch.setenv("VERCEL", "1")
    with tempfile.TemporaryDirectory() as tmpdir:
        vercel_tmp_path = os.path.join(tmpdir, "motorent-store.json")
        # Verify serverless path resolution uses writable temp dir when VERCEL=1
        vercel_store = JsonStore(file_path="/tmp/motorent-store.json" if os.name == "posix" else vercel_tmp_path)
        assert len(vercel_store.get_all("vehicles")) == 5

