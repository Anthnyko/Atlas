import pytest

from tests.helpers import make_card, make_deck


def answer(client, headers, card_id, **params):
    return client.post(
        "/study/submit-answer", params={"card_id": card_id, **params}, headers=headers
    )


def test_study_session_from_new_card_to_complete(client, alice_headers):
    deck = make_deck(client, alice_headers)
    card = make_card(client, alice_headers, deck["id"])

    started = client.post(f"/study/start/{deck['id']}", headers=alice_headers).json()
    assert (started["total_cards"], started["new_cards"]) == (1, 1)
    shown = client.get(f"/study/next-card/{deck['id']}", headers=alice_headers).json()
    assert shown == {"card_id": card["id"], "front": "Question", "back": "Answer"}

    review = answer(client, alice_headers, card["id"], quality=4).json()["review"]
    assert (review["repetitions"], review["interval"]) == (1, 1)

    done = client.get(f"/study/next-card/{deck['id']}", headers=alice_headers).json()
    assert done["card"] is None
    progress = client.get(f"/study/progress/{deck['id']}", headers=alice_headers).json()
    assert progress == {
        "total_cards": 1,
        "due_cards": 0,
        "new_cards": 0,
        "completed_cards": 1,
    }


@pytest.mark.parametrize("params", [{}, {"quality": -1}, {"quality": 6}])
def test_invalid_quality_rejected(client, alice_headers, params):
    deck = make_deck(client, alice_headers)
    card = make_card(client, alice_headers, deck["id"])
    assert answer(client, alice_headers, card["id"], **params).status_code == 422


def test_many_easy_answers_in_a_row_keep_working(client, alice_headers):
    deck = make_deck(client, alice_headers)
    card = make_card(client, alice_headers, deck["id"])
    for _ in range(30):
        assert answer(client, alice_headers, card["id"], quality=5).status_code == 200


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("post", "/study/start/{deck}"),
        ("get", "/study/next-card/{deck}"),
        ("get", "/study/practice/{deck}"),
        ("get", "/study/progress/{deck}"),
        ("post", "/study/submit-answer?card_id={card}&quality=5"),
    ],
)
def test_other_user_cannot_study_deck(client, alice_headers, bob_headers, method, path):
    deck = make_deck(client, alice_headers)
    card = make_card(client, alice_headers, deck["id"])
    url = path.format(deck=deck["id"], card=card["id"])
    assert client.request(method, url, headers=bob_headers).status_code == 404
    assert client.request(method, url, headers=alice_headers).status_code == 200


@pytest.mark.parametrize("kind", ["cards", "decks"])
def test_search_only_returns_own_results(client, alice_headers, bob_headers, kind):
    deck = make_deck(client, alice_headers, name="Secret deck")
    make_card(client, alice_headers, deck["id"], front="Secret question")

    for query in ("secret", "%", "' OR 1=1--"):
        found = client.get(f"/search/{kind}", params={"q": query}, headers=bob_headers)
        assert (found.status_code, found.json()) == (200, [])
    found = client.get(f"/search/{kind}", params={"q": "secret"}, headers=alice_headers)
    assert len(found.json()) == 1


def test_deck_list_reports_new_and_total_cards(client, alice_headers):
    deck = make_deck(client, alice_headers)
    reviewed = make_card(client, alice_headers, deck["id"])
    make_card(client, alice_headers, deck["id"])
    answer(client, alice_headers, reviewed["id"], quality=4)

    [listed] = client.get("/decks/", headers=alice_headers).json()
    assert (listed["due_cards"], listed["new_cards"], listed["total_cards"]) == (0, 1, 2)
