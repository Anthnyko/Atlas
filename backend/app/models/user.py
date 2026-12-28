from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship

from app.db.base import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    # Copied into each JWT. Raising it cancels every token issued before.
    token_version = Column(Integer, default=0, server_default="0", nullable=False)

    decks = relationship("Deck", back_populates="owner")

