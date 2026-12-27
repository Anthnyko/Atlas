"""The import and export routers are not mounted in app.main yet. These tests
keep them safe for when they are."""

import importlib

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.db.session import get_db
from tests.database import override_get_db
from tests.helpers import make_tag

DECK = {
    "deck": {"name": "Biology", "description": "Cells"},
    "cards": [
        {"front": "Q1", "back": "A1", "tags": ["exam", "week-1"]},
        {"front": "Q2", "back": "A2", "tags": ["exam"]},
    ],
}


@pytest.fixture()
def transfer_client(client):
    app = FastAPI()
    app.dependency_overrides[get_db] = override_get_db
    for name in ("import", "export"):
        app.include_router(importlib.import_module(f"app.routers.{name}").router)
    return TestClient(app)


def test_export_returns_what_was_imported(client, transfer_client, alice_headers):
    make_tag(client, alice_headers, "exam")
    imported = transfer_client.post("/import/", json=DECK, headers=alice_headers)
    assert imported.status_code == 200, imported.text

    deck_id = imported.json()["deck_id"]
    exported = transfer_client.get(f"/export/{deck_id}", headers=alice_headers).json()
    for card in exported["cards"]:
        card["tags"].sort()
    assert exported == DECK


def test_cannot_export_another_users_deck(transfer_client, alice_headers, bob_headers):
    imported = transfer_client.post("/import/", json=DECK, headers=alice_headers)
    deck_id = imported.json()["deck_id"]
    response = transfer_client.get(f"/export/{deck_id}", headers=bob_headers)
    assert response.status_code == 404


def test_malformed_import_rejected(transfer_client, alice_headers):
    response = transfer_client.post("/import/", json={"deck": {}}, headers=alice_headers)
    assert response.status_code == 422
