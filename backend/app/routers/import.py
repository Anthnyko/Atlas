from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.dependencies.auth import get_current_user
from app.models.deck import Deck
from app.models.card import Card
from app.models.tag import Tag
from app.models.user import User
from app.schemas.deck_import import DeckImport

router = APIRouter(prefix="/import", tags=["import"])

@router.post("/")
def import_deck(data: DeckImport, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    tags = {tag.name: tag for tag in db.query(Tag).filter(Tag.owner_id == current_user.id)}
    deck = Deck(name=data.deck.name, description=data.deck.description, owner_id=current_user.id)

    for card_data in data.cards:
        card = Card(front=card_data.front, back=card_data.back)
        for name in dict.fromkeys(card_data.tags):
            if name not in tags:
                tags[name] = Tag(name=name, owner_id=current_user.id)
            card.tags.append(tags[name])
        deck.cards.append(card)

    # One commit, so a failure part-way leaves nothing behind.
    db.add(deck)
    db.commit()
    db.refresh(deck)

    return {"message": "Deck imported", "deck_id": deck.id}
