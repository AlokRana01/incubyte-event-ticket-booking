import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.security import hash_password, verify_password
from app.models.user import User, UserRole


def test_seed_admin_rejects_non_development_environment(db_session: Session) -> None:
    """Seed command must refuse to run outside development environments."""
    from app.cli.seed_admin import SeedAdminError, seed_admin_user

    prod_settings = Settings(
        app_env="production",
        seed_admin_name="Prod Admin",
        seed_admin_email="admin@example.com",
        seed_admin_password="StrongAdminPassword!1",
    )

    with pytest.raises(SeedAdminError, match="development"):
        seed_admin_user(db_session, prod_settings)


def test_seed_admin_requires_env_credentials(db_session: Session) -> None:
    """Seed command must fail when admin email or password is missing."""
    from app.cli.seed_admin import SeedAdminError, seed_admin_user

    dev_settings = Settings(
        app_env="development",
        seed_admin_name="Dev Admin",
        seed_admin_email="",
        seed_admin_password="",
    )

    with pytest.raises(SeedAdminError, match="SEED_ADMIN"):
        seed_admin_user(db_session, dev_settings)


def test_seed_admin_creates_hashed_admin_idempotently(db_session: Session) -> None:
    """Seed command creates an ADMIN user with Argon2id hash and is idempotent."""
    from app.cli.seed_admin import seed_admin_user

    dev_settings = Settings(
        app_env="development",
        seed_admin_name="Dev Admin",
        seed_admin_email="SeedAdmin@Example.com",
        seed_admin_password="StrongAdminPassword!1",
    )

    admin, created = seed_admin_user(db_session, dev_settings)
    assert created is True
    assert admin.email == "seedadmin@example.com"
    assert admin.role == UserRole.ADMIN
    assert admin.password_hash.startswith("$argon2id$")
    assert verify_password("StrongAdminPassword!1", admin.password_hash) is True

    admin_again, created_again = seed_admin_user(db_session, dev_settings)
    assert created_again is False
    assert admin_again.id == admin.id

    all_admins = db_session.scalars(
        select(User).where(User.email == "seedadmin@example.com")
    ).all()
    assert len(all_admins) == 1


def test_seed_admin_does_not_escalate_existing_user(db_session: Session) -> None:
    """Seed command refuses to promote an existing standard USER account."""
    from app.cli.seed_admin import SeedAdminError, seed_admin_user

    existing_user = User(
        name="Regular User",
        email="user@example.com",
        password_hash=hash_password("UserPass123!"),
        role=UserRole.USER,
    )
    db_session.add(existing_user)
    db_session.commit()

    dev_settings = Settings(
        app_env="development",
        seed_admin_name="Admin Attempt",
        seed_admin_email="user@example.com",
        seed_admin_password="StrongAdminPassword!1",
    )

    with pytest.raises(SeedAdminError, match="already exists"):
        seed_admin_user(db_session, dev_settings)
