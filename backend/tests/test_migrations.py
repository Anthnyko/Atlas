import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import text

from app.core.config import settings
from tests.database import TEST_DATABASE_URL, engine

pytestmark = pytest.mark.skipif(
    not TEST_DATABASE_URL, reason="migrations need PostgreSQL (set TEST_DATABASE_URL)"
)

TAGS_ON_CARDS = text(
    "SELECT card_tags.card_id, tags.name FROM card_tags "
    "JOIN tags ON tags.id = card_tags.tag_id ORDER BY card_id, name"
)


def test_shared_tags_are_split_between_owners_without_losing_any(monkeypatch):
    monkeypatch.setattr(settings, "DATABASE_URL", TEST_DATABASE_URL)
    alembic = Config("alembic.ini")
    with engine.begin() as db:
        db.execute(text("DROP SCHEMA public CASCADE"))
        db.execute(text("CREATE SCHEMA public"))

    command.upgrade(alembic, "9d2f84a71c1b")
    with engine.begin() as db:
        for statement in (
            "INSERT INTO users (id, email, hashed_password) VALUES (1, 'a@x.com', 'h'), (2, 'b@x.com', 'h')",
            "INSERT INTO decks (id, name, owner_id) VALUES (1, 'A', 1), (2, 'B', 2)",
            "INSERT INTO cards (id, front, back, deck_id) VALUES (1, 'q', 'a', 1), (2, 'q', 'a', 1), (3, 'q', 'a', 2)",
            "INSERT INTO tags (name) VALUES ('shared'), ('only-a'), ('unused')",
            "INSERT INTO card_tags (card_id, tag_id) SELECT cards.id, tags.id FROM cards, tags WHERE tags.name = 'shared'",
            "INSERT INTO card_tags (card_id, tag_id) SELECT 1, id FROM tags WHERE name = 'only-a'",
        ):
            db.execute(text(statement))
        before = db.execute(TAGS_ON_CARDS).all()

    command.upgrade(alembic, "head")
    with engine.connect() as db:
        assert db.execute(TAGS_ON_CARDS).all() == before
        owned = db.execute(text("SELECT owner_id, name FROM tags ORDER BY 1, 2")).all()
        assert owned == [(1, "only-a"), (1, "shared"), (2, "shared")]
    # Fails if a model was changed without adding a migration for it.
    command.check(alembic)

    command.downgrade(alembic, "9d2f84a71c1b")
    with engine.begin() as db:
        assert db.execute(TAGS_ON_CARDS).all() == before
        db.execute(text("DROP SCHEMA public CASCADE"))
        db.execute(text("CREATE SCHEMA public"))
