import os

# Overwrite, not setdefault: the shell may point at the production database.
os.environ["DATABASE_URL"] = "sqlite://"
os.environ.setdefault("JWT_SECRET", "test-secret-not-for-production")
os.environ.setdefault("JWT_ALGORITHM", "HS256")
os.environ.setdefault("ACCESS_TOKEN_EXPIRE_MINUTES", "30")

import pytest
from fastapi.testclient import TestClient

from app.core.login_throttle import login_throttle
from app.db.base import Base
from app.db.session import get_db
from app.main import app

from app.models import card, deck, review_history, tag, user
from tests.database import engine, override_get_db


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    app.dependency_overrides[get_db] = override_get_db
    login_throttle.reset()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def register_and_login(client, email, password="correct-horse-battery"):
    register = client.post(
        "/auth/register", json={"email": email, "password": password}
    )
    assert register.status_code == 200, register.text
    login = client.post(
        "/auth/login", json={"email": email, "password": password}
    )
    assert login.status_code == 200, login.text
    token = login.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def alice_headers(client):
    return register_and_login(client, "alice@example.com")


@pytest.fixture()
def bob_headers(client):
    return register_and_login(client, "bob@example.com")
