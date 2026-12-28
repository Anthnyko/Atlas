from pydantic import BaseModel
from app.schemas.card import CardUpdate
from app.schemas.deck import DeckCreate
from app.schemas.fields import TagName

class ImportedCard(CardUpdate):
    tags: list[TagName] = []

class DeckImport(BaseModel):
    deck: DeckCreate
    cards: list[ImportedCard]
