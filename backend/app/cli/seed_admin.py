import sys

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.user import User, UserRole
from app.services.auth_service import normalize_email

ALLOWED_SEED_ENVIRONMENTS = {"development", "dev", "local"}


class SeedAdminError(Exception):
    """Raised when development admin seeding preconditions are not met."""


def seed_admin_user(db: Session, settings: Settings) -> tuple[User, bool]:
    """Provision an ADMIN user from environment variables in development mode only."""
    if settings.app_env.strip().lower() not in ALLOWED_SEED_ENVIRONMENTS:
        raise SeedAdminError(
            "Admin seeding is only permitted in development environments.",
        )

    email_raw = settings.seed_admin_email.strip()
    password = settings.seed_admin_password
    name = settings.seed_admin_name.strip() or "Admin User"
    if not email_raw or not password:
        raise SeedAdminError(
            "SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be configured.",
        )

    email = normalize_email(email_raw)
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        if existing.role != UserRole.ADMIN:
            raise SeedAdminError(
                f"Account with email '{email}' already exists with non-admin role.",
            )
        return existing, False

    admin = User(
        name=name,
        email=email,
        password_hash=hash_password(password),
        role=UserRole.ADMIN,
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin, True


def main() -> int:
    """CLI entry point for seeding a development admin account."""
    settings = get_settings()
    with SessionLocal() as db:
        try:
            admin, created = seed_admin_user(db, settings)
        except SeedAdminError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1

    status_label = "Created" if created else "Already exists"
    print(f"{status_label}: admin account '{admin.email}' ({admin.id})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
