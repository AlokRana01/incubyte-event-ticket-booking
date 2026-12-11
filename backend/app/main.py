from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes.auth import router as auth_router
from app.api.routes.bookings import router as bookings_router
from app.api.routes.events import router as events_router
from app.api.routes.health import router as health_router
from app.core.config import get_settings
from app.services.upload_service import UPLOADS_ROOT, ensure_upload_directories


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_settings()
    ensure_upload_directories()

    application = FastAPI(
        title=settings.app_name,
        debug=settings.debug,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health_router, prefix="/api")
    application.include_router(auth_router, prefix="/api")
    application.include_router(events_router, prefix="/api")
    application.include_router(bookings_router, prefix="/api")
    application.mount("/uploads", StaticFiles(directory=str(UPLOADS_ROOT)), name="uploads")

    return application


app = create_app()
