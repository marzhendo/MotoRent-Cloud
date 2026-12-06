import os
import shutil
import tempfile
import pytest

_PYTEST_STORE_DIR = tempfile.mkdtemp(prefix="motorent_pytest_")
os.environ["DATA_STORE_PATH"] = os.path.join(_PYTEST_STORE_DIR, "store.json")

from app.store import store  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def cleanup_pytest_store_dir():
    yield
    shutil.rmtree(_PYTEST_STORE_DIR, ignore_errors=True)


@pytest.fixture(autouse=True)
def reset_store_state_before_each_test():
    store.reset_to_seed()
    yield
    store.reset_to_seed()
