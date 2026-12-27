import importlib
import pkgutil
import re

from fastapi import FastAPI
from fastapi.testclient import TestClient

import app.routers
from app.db.session import get_db
from app.main import app as atlas_app
from tests.database import override_get_db

# Adding a route here makes it reachable without signing in. Do it on purpose.
PUBLIC_ROUTES = {
    ("post", "/auth/register"),
    ("post", "/auth/login"),
    ("get", "/health"),
    ("get", "/health/db"),
}


def routes_open_to_strangers(app):
    client = TestClient(app)
    operations = [
        (method, path)
        for path, methods in app.openapi()["paths"].items()
        for method in methods
        if (method, path) not in PUBLIC_ROUTES
    ]
    assert operations
    return [
        (method, path)
        for method, path in operations
        if client.request(method, re.sub(r"{\w+}", "1", path)).status_code != 401
    ]


def test_every_live_route_requires_login(client):
    assert routes_open_to_strangers(atlas_app) == []


def test_every_router_file_requires_login_even_if_not_mounted(client):
    unmounted_app = FastAPI()
    unmounted_app.dependency_overrides[get_db] = override_get_db
    for module in pkgutil.iter_modules(app.routers.__path__):
        router = importlib.import_module(f"app.routers.{module.name}").router
        unmounted_app.include_router(router)

    assert routes_open_to_strangers(unmounted_app) == []
