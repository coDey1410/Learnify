# PostgreSQL Schema & Upsert Queries

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(32) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    display_name VARCHAR(64) NOT NULL,
    bio TEXT DEFAULT '',
    avatar_url TEXT,
    current_streak INT NOT NULL DEFAULT 0,
    longest_streak INT NOT NULL DEFAULT 0,
    last_active_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    slug VARCHAR(60) NOT NULL,
    color_hex VARCHAR(7) NOT NULL DEFAULT '#10B981',
    total_logs_count INT NOT NULL DEFAULT 0,
    total_posts_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, slug)
);

CREATE TABLE learning_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
    title VARCHAR(160) NOT NULL,
    notes TEXT DEFAULT '',
    duration_minutes INT NOT NULL DEFAULT 0 CHECK (duration_minutes >= 0),
    learned_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
    source_log_id UUID REFERENCES learning_logs(id) ON DELETE SET NULL,
    slug VARCHAR(200) UNIQUE NOT NULL,
    title VARCHAR(160) NOT NULL,
    content_markdown TEXT NOT NULL,
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    likes_count INT NOT NULL DEFAULT 0,
    comments_count INT NOT NULL DEFAULT 0,
    published_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE daily_activity_heatmap (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    activity_date DATE NOT NULL,
    private_logs_count INT NOT NULL DEFAULT 0,
    public_posts_count INT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, activity_date)
);

CREATE TABLE post_likes (
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (post_id, user_id)
);

CREATE TABLE post_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for <50ms queries at 10k+ users
CREATE INDEX idx_logs_user_learned_date ON learning_logs(user_id, learned_date DESC);
CREATE INDEX idx_posts_user_pub_date ON posts(user_id, published_date DESC) WHERE is_published = TRUE;
CREATE INDEX idx_posts_user_topic_date ON posts(user_id, topic_id, published_date DESC) WHERE is_published = TRUE;
CREATE INDEX idx_heatmap_user_date ON daily_activity_heatmap(user_id, activity_date DESC);
CREATE INDEX idx_comments_post_created ON post_comments(post_id, created_at ASC);