def make_deck(client, headers, name="Biology"):
    response = client.post("/decks/", json={"name": name}, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


def make_card(client, headers, deck_id, front="Question", back="Answer"):
    response = client.post(
        "/cards/",
        json={"front": front, "back": back, "deck_id": deck_id},
        headers=headers,
    )
    assert response.status_code == 201, response.text
    return response.json()


def make_tag(client, headers, name):
    response = client.post("/tags/", json={"name": name}, headers=headers)
    assert response.status_code == 200, response.text
    return response.json()


def assign_tag(client, headers, card_id, tag_id):
    return client.post(
        "/tags/assign", params={"card_id": card_id, "tag_id": tag_id}, headers=headers
    )
