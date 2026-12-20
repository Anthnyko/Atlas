from datetime import timedelta

from app.core.security import create_access_token


def make_deck(client, headers, name="Biology"):
    response = client.post(
        "/decks/", json={"name": name, "description": "Cells"}, headers=headers
    )
    assert response.status_code == 201, response.text
    return response.json()


def make_card(client, headers, deck_id):
    response = client.post(
        "/cards/",
        json={"front": "Powerhouse of the cell?", "back": "Mitochondria", "deck_id": deck_id},
        headers=headers,
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_register_login_and_me(client):
    register = client.post(
        "/auth/register",
        json={"email": "new@example.com", "password": "correct-horse-battery"},
    )
    assert register.status_code == 200
    assert register.json()["email"] == "new@example.com"
    assert "hashed_password" not in register.json()

    login = client.post(
        "/auth/login",
        json={"email": "new@example.com", "password": "correct-horse-battery"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "new@example.com"


def test_duplicate_email_rejected(client, alice_headers):
    response = client.post(
        "/auth/register",
        json={"email": "alice@example.com", "password": "another-password"},
    )
    assert response.status_code == 400


def test_login_wrong_password_rejected(client, alice_headers):
    response = client.post(
        "/auth/login",
        json={"email": "alice@example.com", "password": "wrong-password"},
    )
    assert response.status_code == 401


def test_login_unknown_email_rejected(client):
    response = client.post(
        "/auth/login",
        json={"email": "ghost@example.com", "password": "whatever-password"},
    )
    assert response.status_code == 401


def test_protected_route_requires_token(client):
    assert client.get("/decks/").status_code == 401
    assert client.get("/auth/me").status_code == 401


def test_expired_token_rejected(client, alice_headers):
    expired = create_access_token({"sub": "1"}, expires_delta=timedelta(minutes=-1))
    response = client.get(
        "/auth/me", headers={"Authorization": f"Bearer {expired}"}
    )
    assert response.status_code == 401


def test_garbage_token_rejected(client):
    response = client.get(
        "/auth/me", headers={"Authorization": "Bearer not-a-real-token"}
    )
    assert response.status_code == 401


def test_owner_can_create_read_and_delete_deck(client, alice_headers):
    deck = make_deck(client, alice_headers)

    listed = client.get("/decks/", headers=alice_headers)
    assert listed.status_code == 200
    assert [d["id"] for d in listed.json()] == [deck["id"]]

    fetched = client.get(f"/decks/{deck['id']}", headers=alice_headers)
    assert fetched.status_code == 200
    assert fetched.json()["name"] == "Biology"

    deleted = client.delete(f"/decks/{deck['id']}", headers=alice_headers)
    assert deleted.status_code == 204
    assert client.get(f"/decks/{deck['id']}", headers=alice_headers).status_code == 404


def test_other_user_cannot_read_deck(client, alice_headers, bob_headers):
    deck = make_deck(client, alice_headers)
    response = client.get(f"/decks/{deck['id']}", headers=bob_headers)
    assert response.status_code == 404


def test_other_user_cannot_delete_deck(client, alice_headers, bob_headers):
    deck = make_deck(client, alice_headers)
    response = client.delete(f"/decks/{deck['id']}", headers=bob_headers)
    assert response.status_code == 404
    # Alice's deck still exists.
    assert client.get(f"/decks/{deck['id']}", headers=alice_headers).status_code == 200


def test_deck_list_only_shows_own_decks(client, alice_headers, bob_headers):
    make_deck(client, alice_headers, name="Alice deck")
    make_deck(client, bob_headers, name="Bob deck")

    alice_list = client.get("/decks/", headers=alice_headers).json()
    bob_list = client.get("/decks/", headers=bob_headers).json()
    assert [d["name"] for d in alice_list] == ["Alice deck"]
    assert [d["name"] for d in bob_list] == ["Bob deck"]


def test_other_user_cannot_list_cards(client, alice_headers, bob_headers):
    deck = make_deck(client, alice_headers)
    make_card(client, alice_headers, deck["id"])
    response = client.get(f"/cards/{deck['id']}", headers=bob_headers)
    assert response.status_code == 404


def test_other_user_cannot_add_card_to_deck(client, alice_headers, bob_headers):
    deck = make_deck(client, alice_headers)
    response = client.post(
        "/cards/",
        json={"front": "Injected", "back": "Card", "deck_id": deck["id"]},
        headers=bob_headers,
    )
    assert response.status_code == 404


def test_other_user_cannot_update_or_delete_card(client, alice_headers, bob_headers):
    deck = make_deck(client, alice_headers)
    card = make_card(client, alice_headers, deck["id"])

    updated = client.put(
        f"/cards/{card['id']}",
        json={"front": "Changed", "back": "Changed"},
        headers=bob_headers,
    )
    assert updated.status_code == 404

    deleted = client.delete(f"/cards/{card['id']}", headers=bob_headers)
    assert deleted.status_code == 404

    cards = client.get(f"/cards/{deck['id']}", headers=alice_headers).json()
    assert len(cards) == 1
    assert cards[0]["front"] == "Powerhouse of the cell?"
