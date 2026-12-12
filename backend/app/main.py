from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.core.config import get_settings
from app.db import Base, engine, SessionLocal
from app.routers import audit, auth, calendar, clients, discussions, documents, finance, hearings, matters, proceedings, push, registers, tasks, venues


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    if settings.auto_create_schema and settings.app_env != "production":
        Base.metadata.create_all(bind=engine)
        try:
            from sqlalchemy import text
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE clients ADD COLUMN physical_file_location VARCHAR(120)"))
        except Exception:
            pass
    yield


settings = get_settings()
app = FastAPI(title=settings.app_name, version="0.1.0", lifespan=lifespan)
cors_regex = r"^https?://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+)(:\d+)?$" if settings.app_env != "production" else None
app.add_middleware(CORSMiddleware, allow_origins=settings.frontend_origins, allow_origin_regex=cors_regex, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

api = "/api/v1"
app.include_router(auth.router, prefix=api)
app.include_router(clients.router, prefix=api)
app.include_router(matters.router, prefix=api)
app.include_router(proceedings.router, prefix=api)
app.include_router(tasks.router, prefix=api)
app.include_router(calendar.router, prefix=api)
app.include_router(hearings.router, prefix=api)
app.include_router(documents.router, prefix=api)
app.include_router(discussions.router, prefix=api)
app.include_router(finance.router, prefix=api)
app.include_router(venues.router, prefix=api)
app.include_router(push.router, prefix=api)
app.include_router(audit.router, prefix=api)
app.include_router(registers.land, prefix=api)
app.include_router(registers.bail, prefix=api)


@app.get("/health", tags=["system"])
@app.get(f"{api}/health", tags=["system"])
def health() -> dict[str, str]:
    return {"status": "ok", "service": settings.app_name}


@app.get("/ready", tags=["system"])
def ready() -> dict[str, str]:
    with SessionLocal() as db:
        db.execute(text("SELECT 1"))
    return {"status": "ready"}
