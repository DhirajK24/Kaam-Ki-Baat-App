"""System health and public runtime configuration endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.dictionaries.multilingual import CATEGORY_DEFAULT_TITLES
from app.models import User
from app.services.location_engine import list_seeded_cities

router = APIRouter(tags=["system"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    """Verify API and SQLite database readiness."""
    db.execute(text("SELECT 1"))
    return {"status": "ok", "service": "kaamkibaat-api"}


@router.get("/config")
def get_config(db: Session = Depends(get_db)):
    """Return safe public metadata (no secrets or keys)."""
    settings = get_settings()
    demo_personas = db.execute(
        select(User).where(User.is_demo == True).order_by(User.id.asc()).limit(14)  # noqa: E712
    ).scalars().all()
    return {
        "app_name": "KaamKiBaat",
        "app_env": settings.app_env,
        "ai_provider": "gemini" if (settings.ai_provider.lower() == "gemini" and bool(settings.gemini_api_key)) else "local",
        "languages": [
            {"code": "hi-IN", "label": "हिन्दी", "english_label": "Hindi"},
            {"code": "mr-IN", "label": "मराठी", "english_label": "Marathi"},
            {"code": "en-IN", "label": "English", "english_label": "English"},
        ],
        "categories": [
            {"id": cid, "label": label} for cid, label in CATEGORY_DEFAULT_TITLES.items()
        ],
        "cities": list_seeded_cities(),
        "demo_personas": [
            {
                "id": u.id,
                "name": u.name,
                "role": u.role,
                "city": u.city,
                "preferred_language": u.preferred_language,
            }
            for u in demo_personas
        ],
    }
