"""Isolated demo session authentication endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.api.v1.helpers import ensure_role_profiles, serialize_profile
from app.database import get_db
from app.models import EmployerProfile, User, WorkerProfile
from app.schemas import DemoSessionRequest
from app.security import (
    clear_session_cookie,
    get_optional_user,
    rate_limiter,
    set_session_cookie,
)
from app.services.location_engine import resolve_city

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/demo-session")
def create_demo_session(
    payload: DemoSessionRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    """Create or activate an isolated demo session cookie."""
    rate_limiter.check(request, "demo-session", limit=40, window_seconds=60)

    if payload.persona_user_id is not None:
        user = db.get(User, payload.persona_user_id)
        if not user or not user.is_demo:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Demo persona not found.",
            )
        if payload.preferred_language:
            user.preferred_language = payload.preferred_language
        ensure_role_profiles(db, user)
        db.commit()
        db.refresh(user)
        set_session_cookie(response, user.id)
        return {"authenticated": True, "profile": serialize_profile(user)}

    city_info = resolve_city(payload.city or "Pune")
    city_name = city_info.name if city_info else (payload.city or "Pune")
    lat = city_info.latitude if city_info else None
    lon = city_info.longitude if city_info else None

    default_name = (
        payload.name.strip()
        if payload.name and payload.name.strip()
        else ("Demo Employer" if payload.role == "employer" else "Demo Worker")
    )

    user = User(
        role=payload.role,
        name=default_name,
        phone="00000-99999",
        preferred_language=payload.preferred_language,
        city=city_name,
        latitude=lat,
        longitude=lon,
        is_demo=True,
    )
    db.add(user)
    db.flush()

    if payload.role == "worker":
        db.add(WorkerProfile(user_id=user.id, skills="", experience_years=0, wage_frequency="daily"))
    else:
        db.add(
            EmployerProfile(
                user_id=user.id,
                business_name=f"{default_name} Business (Demo)",
                business_type="Local Employer",
                city=city_name,
            )
        )

    db.commit()
    db.refresh(user)
    set_session_cookie(response, user.id)
    return {"authenticated": True, "profile": serialize_profile(user)}


@router.get("/session")
def get_session(user: User | None = Depends(get_optional_user)):
    """Inspect current authenticated demo session."""
    if not user:
        return {"authenticated": False, "profile": None}
    return {"authenticated": True, "profile": serialize_profile(user)}


@router.post("/logout")
def logout(response: Response):
    """Clear active demo session cookie."""
    clear_session_cookie(response)
    return {"authenticated": False}
