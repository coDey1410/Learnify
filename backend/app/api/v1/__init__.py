from fastapi import APIRouter

from app.api.v1.auth import router as auth_router
from app.api.v1.logs import router as logs_router
from app.api.v1.posts import router as posts_router
from app.api.v1.profiles import router as profiles_router
from app.api.v1.share import router as share_router
from app.api.v1.topics import router as topics_router

api_v1_router = APIRouter()
api_v1_router.include_router(auth_router)
api_v1_router.include_router(topics_router)
api_v1_router.include_router(logs_router)
api_v1_router.include_router(posts_router)
api_v1_router.include_router(profiles_router)
api_v1_router.include_router(share_router)

__all__ = [
    "api_v1_router",
    "auth_router",
    "logs_router",
    "posts_router",
    "profiles_router",
    "share_router",
    "topics_router",
]
