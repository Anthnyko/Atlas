from app.models.tag import Tag
from app.routers import tags as tags_router
from tests.database import TestingSessionLocal
from tests.helpers import assign_tag, make_card, make_deck, make_tag


def test_owner_can_assign_find_and_remove_tag(client, alice_headers):
    deck = make_deck(client, alice_headers)
    card = make_card(client, alice_headers, deck["id"])
    tag = make_tag(client, alice_headers, "exam-1")

    assert assign_tag(client, alice_headers, card["id"], tag["id"]).status_code == 200
    # Assigning twice must not fail or duplicate the tag.
    assert assign_tag(client, alice_headers, card["id"], tag["id"]).status_code == 200
    cards = client.get(f"/cards/{deck['id']}", headers=alice_headers).json()
    assert [t["name"] for t in cards[0]["tags"]] == ["exam-1"]
    found = client.get("/search/tags", params={"q": "EXAM"}, headers=alice_headers)
    assert found.json() == [{"id": tag["id"], "name": "exam-1"}]

    removed = client.post(
        "/tags/remove",
        params={"card_id": card["id"], "tag_id": tag["id"]},
        headers=alice_headers,
    )
    assert removed.status_code == 200
    cards = client.get(f"/cards/{deck['id']}", headers=alice_headers).json()
    assert cards[0]["tags"] == []


def test_cannot_read_another_users_tag_by_guessing_its_id(
    client, alice_headers, bob_headers
):
    private_tag = make_tag(client, alice_headers, "therapy-notes")
    deck = make_deck(client, bob_headers)
    card = make_card(client, bob_headers, deck["id"])

    response = assign_tag(client, bob_headers, card["id"], private_tag["id"])

    assert response.status_code == 404
    cards = client.get(f"/cards/{deck['id']}", headers=bob_headers).json()
    assert cards[0]["tags"] == []


def test_same_tag_name_is_separate_for_each_user(client, alice_headers, bob_headers):
    alice_tag = make_tag(client, alice_headers, "biology")
    assert make_tag(client, alice_headers, "biology")["id"] == alice_tag["id"]
    # A shared id would reveal that someone else already uses this name.
    assert make_tag(client, bob_headers, "biology")["id"] != alice_tag["id"]


def test_tag_created_by_a_simultaneous_request_is_reused(
    client, alice_headers, monkeypatch
):
    real_find_tag = tags_router.find_tag
    created_elsewhere = []

    def find_tag_just_too_early(name, owner_id, db):
        found = real_find_tag(name, owner_id, db)
        if not created_elsewhere:
            with TestingSessionLocal() as other_request:
                tag = Tag(name=name, owner_id=owner_id)
                other_request.add(tag)
                other_request.commit()
                created_elsewhere.append(tag.id)
        return found

    monkeypatch.setattr(tags_router, "find_tag", find_tag_just_too_early)
    assert make_tag(client, alice_headers, "race")["id"] == created_elsewhere[0]
