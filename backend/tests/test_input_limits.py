import pytest

from tests.helpers import make_card, make_deck

TOO_BIG_ID = 99_999_999_999


@pytest.mark.parametrize("name", ["", "   ", "a\0b", "x" * 201])
def test_bad_deck_name_rejected(client, alice_headers, name):
    response = client.post("/decks/", json={"name": name}, headers=alice_headers)
    assert response.status_code == 422


@pytest.mark.parametrize("name", ["", "   ", "a\0b", "x" * 51])
def test_bad_tag_name_rejected(client, alice_headers, name):
    response = client.post("/tags/", json={"name": name}, headers=alice_headers)
    assert response.status_code == 422


@pytest.mark.parametrize("text", ["", "   ", "a\0b", "x" * 10_001])
def test_bad_card_text_rejected_on_create_and_update(client, alice_headers, text):
    deck = make_deck(client, alice_headers)
    card = make_card(client, alice_headers, deck["id"])
    created = client.post(
        "/cards/",
        json={"front": text, "back": "ok", "deck_id": deck["id"]},
        headers=alice_headers,
    )
    updated = client.put(
        f"/cards/{card['id']}", json={"front": "ok", "back": text}, headers=alice_headers
    )
    assert (created.status_code, updated.status_code) == (422, 422)


def test_card_formatting_is_preserved(client, alice_headers):
    deck = make_deck(client, alice_headers)
    code = "    def f():\n        return 1\n"
    assert make_card(client, alice_headers, deck["id"], front=code)["front"] == code


@pytest.mark.parametrize("query", ["\0", "x" * 201])
@pytest.mark.parametrize("kind", ["cards", "decks", "tags"])
def test_bad_search_rejected(client, alice_headers, kind, query):
    response = client.get(f"/search/{kind}", params={"q": query}, headers=alice_headers)
    assert response.status_code == 422


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("get", f"/decks/{TOO_BIG_ID}"),
        ("delete", f"/decks/{TOO_BIG_ID}"),
        ("get", f"/cards/{TOO_BIG_ID}"),
        ("delete", f"/cards/{TOO_BIG_ID}"),
        ("post", f"/study/start/{TOO_BIG_ID}"),
        ("get", f"/study/next-card/{TOO_BIG_ID}"),
        ("get", f"/study/practice/{TOO_BIG_ID}"),
        ("get", f"/study/progress/{TOO_BIG_ID}"),
        ("post", f"/study/submit-answer?card_id={TOO_BIG_ID}&quality=5"),
        ("post", f"/tags/assign?card_id={TOO_BIG_ID}&tag_id=1"),
        ("post", f"/tags/remove?card_id=1&tag_id={TOO_BIG_ID}"),
    ],
)
def test_id_too_big_for_the_database_rejected(client, alice_headers, method, path):
    assert client.request(method, path, headers=alice_headers).status_code == 422


def test_oversized_request_rejected_before_it_is_parsed(client):
    big = b"x" * 1_100_000
    assert client.post("/auth/login", content=big).status_code == 413
    # An iterator is sent in chunks, without a Content-Length to check.
    chunks = (big[i : i + 100_000] for i in range(0, len(big), 100_000))
    headers = {"Content-Type": "application/json"}
    response = client.post("/auth/login", content=chunks, headers=headers)
    assert response.status_code == 413
