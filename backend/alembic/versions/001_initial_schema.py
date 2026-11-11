"""initial_schema

Revision ID: 001_initial_schema
Revises: 
Create Date: 2026-11-11 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '001_initial_schema'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. users table
    op.create_table(
        'users',
        sa.Column('id', postgresql.UUID(as_uuid=True), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('username', sa.String(length=32), nullable=False),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('password_hash', sa.Text(), nullable=False),
        sa.Column('display_name', sa.String(length=64), nullable=False),
        sa.Column('bio', sa.Text(), server_default=sa.text("''"), nullable=False),
        sa.Column('avatar_url', sa.Text(), nullable=True),
        sa.Column('current_streak', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('longest_streak', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('last_active_date', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()'), nullable=False),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_users')),
        sa.UniqueConstraint('email', name=op.f('uq_users_email')),
        sa.UniqueConstraint('username', name=op.f('uq_users_username')),
    )
    op.create_index(op.f('ix_users_email'), 'users', ['email'], unique=True)
    op.create_index(op.f('ix_users_username'), 'users', ['username'], unique=True)

    # 2. topics table
    op.create_table(
        'topics',
        sa.Column('id', postgresql.UUID(as_uuid=True), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('name', sa.String(length=50), nullable=False),
        sa.Column('slug', sa.String(length=60), nullable=False),
        sa.Column('color_hex', sa.String(length=7), server_default=sa.text("'#10B981'"), nullable=False),
        sa.Column('total_logs_count', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('total_posts_count', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_topics_user_id_users'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_topics')),
        sa.UniqueConstraint('user_id', 'slug', name='uq_topics_user_id_slug'),
    )

    # 3. learning_logs table
    op.create_table(
        'learning_logs',
        sa.Column('id', postgresql.UUID(as_uuid=True), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('topic_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('title', sa.String(length=160), nullable=False),
        sa.Column('notes', sa.Text(), server_default=sa.text("''"), nullable=False),
        sa.Column('duration_minutes', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('learned_date', sa.Date(), server_default=sa.text('CURRENT_DATE'), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()'), nullable=False),
        sa.CheckConstraint('duration_minutes >= 0', name='duration_minutes_non_negative'),
        sa.ForeignKeyConstraint(['topic_id'], ['topics.id'], name=op.f('fk_learning_logs_topic_id_topics'), ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_learning_logs_user_id_users'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_learning_logs')),
    )
    op.create_index('idx_logs_user_learned_date', 'learning_logs', ['user_id', sa.text('learned_date DESC')], unique=False)

    # 4. posts table
    op.create_table(
        'posts',
        sa.Column('id', postgresql.UUID(as_uuid=True), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('topic_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('source_log_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('slug', sa.String(length=200), nullable=False),
        sa.Column('title', sa.String(length=160), nullable=False),
        sa.Column('content_markdown', sa.Text(), nullable=False),
        sa.Column('is_published', sa.Boolean(), server_default=sa.text('true'), nullable=False),
        sa.Column('likes_count', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('comments_count', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('published_date', sa.Date(), server_default=sa.text('CURRENT_DATE'), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()'), nullable=False),
        sa.ForeignKeyConstraint(['source_log_id'], ['learning_logs.id'], name=op.f('fk_posts_source_log_id_learning_logs'), ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['topic_id'], ['topics.id'], name=op.f('fk_posts_topic_id_topics'), ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_posts_user_id_users'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_posts')),
        sa.UniqueConstraint('slug', name=op.f('uq_posts_slug')),
    )
    op.create_index('idx_posts_user_pub_date', 'posts', ['user_id', sa.text('published_date DESC')], unique=False, postgresql_where=sa.text('is_published = TRUE'))
    op.create_index('idx_posts_user_topic_date', 'posts', ['user_id', 'topic_id', sa.text('published_date DESC')], unique=False, postgresql_where=sa.text('is_published = TRUE'))

    # 5. daily_activity_heatmap table
    op.create_table(
        'daily_activity_heatmap',
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('activity_date', sa.Date(), nullable=False),
        sa.Column('private_logs_count', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('public_posts_count', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_daily_activity_heatmap_user_id_users'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('user_id', 'activity_date', name=op.f('pk_daily_activity_heatmap')),
    )
    op.create_index('idx_heatmap_user_date', 'daily_activity_heatmap', ['user_id', sa.text('activity_date DESC')], unique=False)

    # 6. post_likes table
    op.create_table(
        'post_likes',
        sa.Column('post_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()'), nullable=False),
        sa.ForeignKeyConstraint(['post_id'], ['posts.id'], name=op.f('fk_post_likes_post_id_posts'), ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_post_likes_user_id_users'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('post_id', 'user_id', name=op.f('pk_post_likes')),
    )

    # 7. post_comments table
    op.create_table(
        'post_comments',
        sa.Column('id', postgresql.UUID(as_uuid=True), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('post_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('body', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()'), nullable=False),
        sa.CheckConstraint('char_length(body) BETWEEN 1 AND 1000', name='body_length'),
        sa.ForeignKeyConstraint(['post_id'], ['posts.id'], name=op.f('fk_post_comments_post_id_posts'), ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], name=op.f('fk_post_comments_user_id_users'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_post_comments')),
    )
    op.create_index('idx_comments_post_created', 'post_comments', ['post_id', sa.text('created_at ASC')], unique=False)


def downgrade() -> None:
    op.drop_index('idx_comments_post_created', table_name='post_comments')
    op.drop_table('post_comments')
    op.drop_table('post_likes')
    op.drop_index('idx_heatmap_user_date', table_name='daily_activity_heatmap')
    op.drop_table('daily_activity_heatmap')
    op.drop_index('idx_posts_user_topic_date', table_name='posts')
    op.drop_index('idx_posts_user_pub_date', table_name='posts')
    op.drop_table('posts')
    op.drop_index('idx_logs_user_learned_date', table_name='learning_logs')
    op.drop_table('learning_logs')
    op.drop_table('topics')
    op.drop_index(op.f('ix_users_username'), table_name='users')
    op.drop_index(op.f('ix_users_email'), table_name='users')
    op.drop_table('users')

