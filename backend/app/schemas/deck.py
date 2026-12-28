from pydantic import BaseModel
from app.schemas.fields import DeckDescription, DeckName

class DeckCreate(BaseModel):
    name: DeckName
    description: DeckDescription | None = None # allows for no description

class DeckOut(BaseModel):
    id: int
    name: str
    description: str | None = None
    due_cards: int = 0

    class Config:
        from_attributes = True # allows pydantic to read ORM objects
