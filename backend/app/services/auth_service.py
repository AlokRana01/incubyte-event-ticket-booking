import uuid

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User, UserRole
from app.schemas.auth import UserLoginRequest, UserRegisterRequest


class DuplicateEmailError(Exception):
    """Raised when attempting to register with an email that already exists."""


class InvalidCredentialsError(Exception):
    """Raised when login credentials do not match any user."""


def normalize_email(email: str) -> str:
    """Normalize email addresses consistently for storage and lookup."""
    return email.strip().lower()


def register_user(db: Session, payload: UserRegisterRequest) -> User:
    """Create a new USER account with an Argon2id-hashed password."""
    email = normalize_email(str(payload.email))
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        raise DuplicateEmailError("An account with this email already exists.")

    user = User(
        name=payload.name,
        email=email,
        password_hash=hash_password(payload.password),
        # Public registration is strictly restricted to USER accounts.
        role=UserRole.USER,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise DuplicateEmailError("An account with this email already exists.") from exc

    db.refresh(user)
    return user


def authenticate_user(db: Session, payload: UserLoginRequest) -> str:
    """Validate user credentials and issue a signed JWT access token."""
    email = normalize_email(str(payload.email))
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise InvalidCredentialsError("Invalid email or password.")

    return create_access_token(subject=str(user.id), role=user.role.value)


def get_user_by_id(db: Session, user_id: uuid.UUID) -> User | None:
    """Fetch a user record by primary key."""
    return db.get(User, user_id)
