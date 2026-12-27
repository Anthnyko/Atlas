"""give every tag an owner

Tags were shared by all users, which let one user read another's tag names.

Revision ID: 3c1f0a7be952
Revises: 9d2f84a71c1b
"""

from alembic import op
import sqlalchemy as sa


revision = "3c1f0a7be952"
down_revision = "9d2f84a71c1b"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("tags", sa.Column("owner_id", sa.Integer(), nullable=True))
    op.drop_constraint("tags_name_key", "tags", type_="unique")

    # Give each user their own copy of every tag on their cards.
    op.execute(
        "INSERT INTO tags (name, owner_id) "
        "SELECT DISTINCT tags.name, decks.owner_id FROM tags "
        "JOIN card_tags ON card_tags.tag_id = tags.id "
        "JOIN cards ON cards.id = card_tags.card_id "
        "JOIN decks ON decks.id = cards.deck_id"
    )
    op.execute(
        "UPDATE card_tags SET tag_id = own.id "
        "FROM tags AS shared, tags AS own, cards, decks "
        "WHERE shared.id = card_tags.tag_id AND shared.owner_id IS NULL "
        "AND cards.id = card_tags.card_id AND decks.id = cards.deck_id "
        "AND own.owner_id = decks.owner_id AND own.name = shared.name"
    )
    # What is left is on no card, and nothing records who made it.
    op.execute("DELETE FROM tags WHERE owner_id IS NULL")

    op.alter_column("tags", "owner_id", existing_type=sa.Integer(), nullable=False)
    op.create_foreign_key("tags_owner_id_fkey", "tags", "users", ["owner_id"], ["id"])
    op.create_unique_constraint("uq_tags_owner_id_name", "tags", ["owner_id", "name"])


def downgrade() -> None:
    op.execute(
        "UPDATE card_tags SET tag_id = shared.id "
        "FROM tags AS own, (SELECT name, min(id) AS id FROM tags GROUP BY name) AS shared "
        "WHERE own.id = card_tags.tag_id AND shared.name = own.name"
    )
    op.execute("DELETE FROM tags WHERE id NOT IN (SELECT min(id) FROM tags GROUP BY name)")
    op.drop_constraint("uq_tags_owner_id_name", "tags", type_="unique")
    op.drop_constraint("tags_owner_id_fkey", "tags", type_="foreignkey")
    op.drop_column("tags", "owner_id")
    op.create_unique_constraint("tags_name_key", "tags", ["name"])
