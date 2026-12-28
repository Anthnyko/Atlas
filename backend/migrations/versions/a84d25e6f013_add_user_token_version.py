"""add token version to users so logging out cancels tokens

Revision ID: a84d25e6f013
Revises: 3c1f0a7be952
"""

from alembic import op
import sqlalchemy as sa


revision = "a84d25e6f013"
down_revision = "3c1f0a7be952"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("token_version", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade() -> None:
    op.drop_column("users", "token_version")
