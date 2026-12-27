from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.tag import Tag
from app.models.card import Card
from app.models.deck import Deck
from app.schemas.fields import DatabaseId
from app.schemas.tag import TagCreate, TagOut
from app.dependencies.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/tags", tags=["tags"])


def find_tag(name: str, owner_id: int, db: Session) -> Tag | None:
    return db.query(Tag).filter(Tag.name == name, Tag.owner_id == owner_id).first()


def get_owned_card_and_tag(card_id: int, tag_id: int, db: Session, current_user: User) -> tuple[Card, Tag]:
    card = db.query(Card).join(Deck).filter(Card.id == card_id, Deck.owner_id == current_user.id).first()
    tag = db.query(Tag).filter(Tag.id == tag_id, Tag.owner_id == current_user.id).first()
    if not card or not tag:
        raise HTTPException(404, "Card or Tag not found")
    return card, tag


@router.post("/", response_model=TagOut)
def create_tag(tag: TagCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    owner_id = current_user.id
    existing = find_tag(tag.name, owner_id, db)
    if existing:
        return existing

    new_tag = Tag(name=tag.name, owner_id=owner_id)
    db.add(new_tag)
    try:
        db.commit()
    except IntegrityError:
        # Another request created the same tag after the check above.
        db.rollback()
        return find_tag(tag.name, owner_id, db)
    db.refresh(new_tag)
    return new_tag


@router.post("/assign")
def assign_tag(card_id: DatabaseId, tag_id: DatabaseId, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    card, tag = get_owned_card_and_tag(card_id, tag_id, db, current_user)
    if tag not in card.tags:
        card.tags.append(tag)
    try:
        db.commit()
    except IntegrityError:
        # Another request assigned the same tag first, which is the same result.
        db.rollback()
    return {"message": "Tag assigned"}


@router.post("/remove")
def remove_tag(card_id: DatabaseId, tag_id: DatabaseId, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    card, tag = get_owned_card_and_tag(card_id, tag_id, db, current_user)
    if tag in card.tags:
        card.tags.remove(tag)
    db.commit()
    return {"message": "Tag removed"}
