import uuid

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    get_password_hash,
    verify_password,
)
from app.main import app


def test_password_hashing():
    raw = "MySuperSecret123!"
    hashed = get_password_hash(raw)
    assert hashed != raw
    assert verify_password(raw, hashed) is True
    assert verify_password("WrongPassword", hashed) is False


def test_jwt_token_creation_and_decoding():
    user_id = uuid.uuid4()
    access = create_access_token(user_id)
    payload = decode_token(access)
    assert payload["sub"] == str(user_id)
    assert payload["type"] == "access"

    refresh = create_refresh_token(user_id)
    refresh_payload = decode_token(refresh)
    assert refresh_payload["sub"] == str(user_id)
    assert refresh_payload["type"] == "refresh"


@pytest.mark.asyncio
async def test_health_check_endpoint():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "version" in data


@pytest.mark.asyncio
async def test_openapi_schema():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/api/v1/openapi.json")
        assert response.status_code == 200
        data = response.json()
        assert data["info"]["title"] == "LearnLog API"
        assert "/api/v1/auth/register" in data["paths"]
        assert "/api/v1/logs/dashboard" in data["paths"]
        assert "/api/v1/posts/slug/{slug}" in data["paths"]
        assert "/api/v1/posts/{post_id}/comments" in data["paths"]
        assert "/api/v1/profiles/{username}" in data["paths"]


@pytest.mark.asyncio
async def test_register_validation_error():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        # Invalid body (missing fields)
        response = await client.post("/api/v1/auth/register", json={})
        assert response.status_code == 422


@pytest.mark.asyncio
async def test_cors_preflight_localhost_3000():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.options(
            "/api/v1/auth/login",
            headers={
                "Origin": "http://localhost:3000",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Authorization,Content-Type",
            },
        )
        assert response.status_code == 200
        assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"
        assert response.headers.get("access-control-allow-credentials") == "true"


@pytest.mark.asyncio
async def test_add_comment_unauthorized():
    fake_post_id = uuid.uuid4()
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.post(
            f"/api/v1/posts/{fake_post_id}/comments",
            json={"body": "Great article!"},
        )
        assert response.status_code == 401
