import pytest

from apps.api import connections


@pytest.fixture(autouse=True)
def offline_warmup(monkeypatch):
    """Sessions open provider connections early. Tests must never reach the network."""
    async def warm(*_, **__):
        pass
    monkeypatch.setattr(connections, "warm", warm)
