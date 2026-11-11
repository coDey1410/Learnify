"""post_moderation

Revision ID: 002_post_moderation
Revises: 001_initial_schema
Create Date: 2026-11-11 20:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '002_post_moderation'
down_revision: Union[str, None] = '001_initial_schema'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'posts',
        sa.Column(
            'moderation_status',
            sa.String(length=20),
            server_default=sa.text("'UNDER_REVIEW'"),
            nullable=False,
        ),
    )
    op.add_column(
        'posts',
        sa.Column(
            'review_feedback',
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=True,
        ),
    )
    op.add_column(
        'posts',
        sa.Column(
            'is_counted_in_heatmap',
            sa.Boolean(),
            server_default=sa.text('FALSE'),
            nullable=False,
        ),
    )
    op.create_index(
        op.f('ix_posts_moderation_status'),
        'posts',
        ['moderation_status'],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f('ix_posts_moderation_status'), table_name='posts')
    op.drop_column('posts', 'is_counted_in_heatmap')
    op.drop_column('posts', 'review_feedback')
    op.drop_column('posts', 'moderation_status')

