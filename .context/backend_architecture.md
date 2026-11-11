# Backend Architecture: FastAPI + Async PostgreSQL

## 1. Tech Stack & Core Libraries
- **Framework:** FastAPI (Python 3.12+)
- **Database:** PostgreSQL 16+
- **ORM & Driver:** SQLAlchemy 2.0 (`AsyncSession`, `mapped_column`, `Mapped`) + `asyncpg`
- **Migrations:** Alembic (configured for async engine)
- **Validation & Settings:** Pydantic v2 + `pydantic-settings`
- **Authentication:** Stateless JWT (`access_token` 30m + `refresh_token` 30d) + `pwdlib` (Argon2/Bcrypt)

## 2. Monorepo Directory Structure
```text
learnlog/
├── docker-compose.yml          # Postgres 16 + FastAPI service
├── backend/
│   ├── pyproject.toml
│   ├── alembic.ini
│   ├── alembic/                # Async database migrations
│   └── app/
│       ├── main.py             # FastAPI app, CORS, lifespan pool init
│       ├── core/
│       │   ├── config.py       # Pydantic BaseSettings
│       │   ├── database.py     # create_async_engine, async_sessionmaker, get_db
│       │   ├── security.py     # JWT encode/decode, password hashing
│       │   └── deps.py         # get_current_user, get_optional_user
│       ├── models/             # SQLAlchemy 2.0 declarative models
│       │   ├── user.py
│       │   ├── topic.py
│       │   ├── learning_log.py
│       │   ├── post.py
│       │   └── social.py       # PostLike, PostComment, DailyActivityHeatmap
│       ├── schemas/            # Pydantic v2 Request/Response schemas
│       ├── services/           # Business logic & atomic DB transactions
│       │   ├── streak_service.py
│       │   ├── heatmap_service.py
│       │   └── post_service.py
│       └── api/
│           └── v1/
│               ├── auth.py
│               ├── topics.py
│               ├── logs.py
│               ├── posts.py
│               ├── profiles.py # Public GitHub-style profile & heatmap endpoints
│               └── share.py    # HTML OpenGraph meta tag responder for share links
└── mobile_app/                 # Flutter client