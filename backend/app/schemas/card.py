from pydantic import BaseModel
from app.schemas.fields import CardText, DatabaseId
from app.schemas.tag import TagOut

class CardUpdate(BaseModel):
    front: CardText
    back: CardText

class CardCreate(CardUpdate):
    deck_id: DatabaseId

class CardOut(BaseModel):
    id: int
    deck_id: int
    front: str
    back: str
    tags: list[TagOut] = []

    class Config:
        from_attributes = True # allows pydantic to read ORM objects
