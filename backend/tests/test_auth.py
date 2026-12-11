from datetime import UTC, datetime, timedelta

import httpx
import jwt
from argon2 import PasswordHasher
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.user import User, UserRole

password_hasher = PasswordHasher()


async def _register_user(
    client: httpx.AsyncClient,
    name: str = "Alice Tester",
    email: str = "alice@example.com",
    password: str = "StrongPass123!",
    extra_fields: dict | None = None,
) -> httpx.Response:
    payload: dict = {"name": name, "email": email, "password": password}
    if extra_fields:
        payload.update(extra_fields)
    return await client.post("/api/auth/register", json=payload)


async def test_user_registration_succeeds(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """1. User registration succeeds and persists the user in PostgreSQL."""
    response = await _register_user(client)

    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Alice Tester"
    assert data["email"] == "alice@example.com"
    assert "id" in data
    assert "created_at" in data

    user = db_session.scalar(select(User).where(User.email == "alice@example.com"))
    assert user is not None
    assert user.name == "Alice Tester"


async def test_duplicate_email_registration_is_rejected(
    client: httpx.AsyncClient,
) -> None:
    """2. Duplicate email registration is rejected."""
    first = await _register_user(client, email="dup@example.com")
    assert first.status_code == 201

    second = await _register_user(client, email="dup@example.com")
    assert second.status_code == 409


async def test_missing_required_fields_are_rejected(
    client: httpx.AsyncClient,
) -> None:
    """3. Missing required fields are rejected."""
    response = await client.post("/api/auth/register", json={"email": "incomplete@example.com"})
    assert response.status_code == 422


async def test_invalid_email_is_rejected(client: httpx.AsyncClient) -> None:
    """4. Invalid email format is rejected."""
    response = await _register_user(client, email="not-a-valid-email")
    assert response.status_code == 422


async def test_password_is_securely_hashed(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """5. Stored password is hashed with Argon2id and never stored in plaintext."""
    raw_password = "MySecretPassword!99"
    response = await _register_user(client, email="hashcheck@example.com", password=raw_password)
    assert response.status_code == 201

    user = db_session.scalar(select(User).where(User.email == "hashcheck@example.com"))
    assert user is not None
    assert user.password_hash != raw_password
    assert user.password_hash.startswith("$argon2id$")
    assert password_hasher.verify(user.password_hash, raw_password) is True


async def test_plaintext_password_is_never_returned(
    client: httpx.AsyncClient,
) -> None:
    """6. Plaintext password and password hash are never returned in auth responses."""
    raw_password = "NeverExposeMe!42"
    reg_response = await _register_user(
        client,
        email="noexposure@example.com",
        password=raw_password,
    )
    assert reg_response.status_code == 201
    reg_body = reg_response.json()
    assert "password" not in reg_body
    assert "password_hash" not in reg_body
    assert raw_password not in reg_response.text

    login_response = await client.post(
        "/api/auth/login",
        json={"email": "noexposure@example.com", "password": raw_password},
    )
    assert login_response.status_code == 200
    assert raw_password not in login_response.text
    assert "password_hash" not in login_response.json()

    token = login_response.json()["access_token"]
    me_response = await client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_response.status_code == 200
    me_body = me_response.json()
    assert "password" not in me_body
    assert "password_hash" not in me_body
    assert raw_password not in me_response.text


async def test_login_succeeds_with_correct_credentials(
    client: httpx.AsyncClient,
) -> None:
    """7. Login succeeds with valid credentials and returns a Bearer JWT."""
    await _register_user(client, email="loginok@example.com", password="CorrectPassword!1")

    response = await client.post(
        "/api/auth/login",
        json={"email": "loginok@example.com", "password": "CorrectPassword!1"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"

    me_response = await client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {data['access_token']}"},
    )
    assert me_response.status_code == 200
    assert me_response.json()["email"] == "loginok@example.com"


async def test_login_fails_with_incorrect_password(
    client: httpx.AsyncClient,
) -> None:
    """8. Login fails with incorrect password."""
    await _register_user(client, email="badpass@example.com", password="CorrectPassword!1")

    response = await client.post(
        "/api/auth/login",
        json={"email": "badpass@example.com", "password": "WrongPassword!9"},
    )
    assert response.status_code == 401


async def test_missing_authentication_token_is_rejected(
    client: httpx.AsyncClient,
) -> None:
    """9. Protected endpoint rejects requests without an authentication token."""
    response = await client.get("/api/auth/me")
    assert response.status_code == 401


async def test_invalid_authentication_token_is_rejected(
    client: httpx.AsyncClient,
) -> None:
    """10. Protected endpoint rejects malformed or invalid tokens."""
    response = await client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer invalid.jwt.token"},
    )
    assert response.status_code == 401


async def test_expired_authentication_token_is_rejected(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """11. Protected endpoint rejects expired JWT tokens."""
    user = User(
        name="Expired Token User",
        email="expired@example.com",
        password_hash=password_hasher.hash("ValidPass123!"),
        role=UserRole.USER,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    settings = get_settings()
    expired_payload = {
        "sub": str(user.id),
        "role": user.role.value,
        "exp": datetime.now(UTC) - timedelta(minutes=5),
    }
    expired_token = jwt.encode(
        expired_payload,
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )

    response = await client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert response.status_code == 401


async def test_normal_user_receives_user_role(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """12. Publicly registered user receives the USER role."""
    response = await _register_user(client, email="normaluser@example.com")
    assert response.status_code == 201
    assert response.json()["role"] == "USER"

    user = db_session.scalar(select(User).where(User.email == "normaluser@example.com"))
    assert user is not None
    assert user.role == UserRole.USER


async def test_public_registration_cannot_assign_admin_role(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """13. Supplying role=ADMIN during public registration never grants ADMIN role."""
    response = await _register_user(
        client,
        email="escalate@example.com",
        extra_fields={"role": "ADMIN"},
    )
    assert response.status_code == 201
    assert response.json()["role"] == "USER"

    user = db_session.scalar(select(User).where(User.email == "escalate@example.com"))
    assert user is not None
    assert user.role == UserRole.USER


async def test_admin_only_route_rejects_normal_users(
    client: httpx.AsyncClient,
) -> None:
    """14. Admin-only route returns 403 Forbidden for normal USER accounts."""
    await _register_user(client, email="regular@example.com", password="UserPass123!")
    login_response = await client.post(
        "/api/auth/login",
        json={"email": "regular@example.com", "password": "UserPass123!"},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]

    response = await client.get(
        "/api/auth/admin-only",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 403


async def test_admin_only_route_accepts_authorized_admins(
    client: httpx.AsyncClient,
    db_session: Session,
) -> None:
    """15. Admin-only route allows requests authenticated as ADMIN."""
    admin_password = "AdminStrongPassword!1"
    admin_user = User(
        name="System Admin",
        email="admin@example.com",
        password_hash=password_hasher.hash(admin_password),
        role=UserRole.ADMIN,
    )
    db_session.add(admin_user)
    db_session.commit()

    login_response = await client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": admin_password},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]

    response = await client.get(
        "/api/auth/admin-only",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert response.json()["role"] == "ADMIN"
