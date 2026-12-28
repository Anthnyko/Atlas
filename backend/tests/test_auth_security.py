import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.models.user import User
from app.routers import auth
from tests.database import TestingSessionLocal

PASSWORD = "correct-horse-battery"


def register(client, email="new@example.com", password=PASSWORD):
    return client.post("/auth/register", json={"email": email, "password": password})


def login(client, email="new@example.com", password=PASSWORD):
    return client.post("/auth/login", json={"email": email, "password": password})


@pytest.mark.parametrize("password", ["", "short12", "nul\0inside", "x" * 73, "é" * 37])
def test_bad_password_rejected_at_registration(client, password):
    assert register(client, password=password).status_code == 422


@pytest.mark.parametrize("password", ["x" * 8, "x" * 72])
def test_password_length_limits_are_inclusive(client, password):
    assert register(client, password=password).status_code == 200
    assert login(client, password=password).status_code == 200


def test_nul_in_login_password_is_not_a_server_error(client, alice_headers):
    assert login(client, "alice@example.com", "nul\0inside").status_code == 422


def test_email_is_case_insensitive(client):
    assert register(client, "Alice@Example.com").json()["email"] == "alice@example.com"
    assert register(client, "ALICE@example.com").status_code == 400
    assert login(client, "aLiCe@example.com").status_code == 200


def test_accounts_created_before_emails_were_lowercased_still_work(client):
    with TestingSessionLocal() as db:
        for email in ("Old@example.com", "old@example.com"):
            hashed = auth.hash_password(f"password-for-{email}")
            db.add(User(email=email, hashed_password=hashed))
        db.commit()

    for email in ("Old@example.com", "old@example.com"):
        assert login(client, email, f"password-for-{email}").status_code == 200


def test_simultaneous_registration_is_rejected_cleanly(client, monkeypatch):
    real_hash = auth.hash_password

    def hash_while_someone_else_registers(password):
        with TestingSessionLocal() as db:
            db.add(User(email="new@example.com", hashed_password="other"))
            db.commit()
        return real_hash(password)

    monkeypatch.setattr(auth, "hash_password", hash_while_someone_else_registers)
    assert register(client).status_code == 400


def test_repeated_failed_logins_are_blocked(client, alice_headers, bob_headers):
    codes = [login(client, "alice@example.com", f"guess-{i}").status_code for i in range(12)]
    assert codes == [401] * 10 + [429] * 2

    # Even the right password waits, or an attacker could tell they found it.
    blocked = login(client, "ALICE@example.com")
    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) > 0
    assert login(client, "bob@example.com").status_code == 200


def test_successful_login_resets_the_failure_count(client, alice_headers):
    for _ in range(3):
        for i in range(9):
            assert login(client, "alice@example.com", f"guess-{i}").status_code == 401
        assert login(client, "alice@example.com").status_code == 200


def test_unknown_email_does_the_same_password_work(client, alice_headers, monkeypatch):
    checked = []
    real_verify = auth.verify_password

    def spy(password, hashed):
        checked.append(hashed)
        return real_verify(password, hashed)

    monkeypatch.setattr(auth, "verify_password", spy)
    unknown = login(client, "ghost@example.com")
    wrong = login(client, "alice@example.com", "wrong-password")
    assert (unknown.status_code, unknown.json()) == (wrong.status_code, wrong.json())
    assert len(checked) == 2


def test_logout_cancels_the_token(client, alice_headers, bob_headers):
    assert client.post("/auth/logout", headers=alice_headers).status_code == 204
    assert client.get("/auth/me", headers=alice_headers).status_code == 401
    assert client.get("/auth/me", headers=bob_headers).status_code == 200
    assert login(client, "alice@example.com").status_code == 200


def test_leaked_or_unsafe_jwt_settings_refuse_to_start():
    valid = {
        "DATABASE_URL": "sqlite://",
        "JWT_SECRET": "a-private-value",
        "JWT_ALGORITHM": "HS256",
        "ACCESS_TOKEN_EXPIRE_MINUTES": 30,
    }
    assert Settings(**valid)
    for bad in ({"JWT_SECRET": "supersecretkey123"}, {"JWT_ALGORITHM": "none"}):
        with pytest.raises(ValidationError):
            Settings(**{**valid, **bad})
