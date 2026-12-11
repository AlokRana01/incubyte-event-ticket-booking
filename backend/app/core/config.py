from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV_FILE = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    app_name: str = "Event Ticket Booking System"
    app_env: str = "development"
    debug: bool = False

    postgres_host: str = "localhost"
    postgres_port: int = 5432
    postgres_db: str = "event_booking_db"
    postgres_test_db: str = "event_booking_test_db"
    postgres_user: str = "postgres"
    postgres_password: str = ""
    database_url: str | None = None
    test_database_url: str | None = None

    jwt_secret_key: str = ""
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 30

    seed_admin_name: str = "Admin User"
    seed_admin_email: str = ""
    seed_admin_password: str = ""

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file=str(ROOT_ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    def _build_postgres_url(self, db_name: str) -> str:
        """Assemble PostgreSQL psycopg URL for the given database name."""
        credentials = (
            f"{self.postgres_user}:{self.postgres_password}"
            if self.postgres_password
            else self.postgres_user
        )
        return (
            f"postgresql+psycopg://{credentials}"
            f"@{self.postgres_host}:{self.postgres_port}/{db_name}"
        )

    @property
    def sqlalchemy_database_url(self) -> str:
        """Return explicit DATABASE_URL or assemble PostgreSQL URL from env fields."""
        if self.database_url:
            return self.database_url
        return self._build_postgres_url(self.postgres_db)

    @property
    def sqlalchemy_test_database_url(self) -> str:
        """Return explicit TEST_DATABASE_URL or assemble PostgreSQL URL for test DB."""
        if self.test_database_url:
            return self.test_database_url
        return self._build_postgres_url(self.postgres_test_db)

    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS origins."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
