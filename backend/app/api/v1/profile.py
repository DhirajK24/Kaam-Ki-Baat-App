"""User profile and role-switching endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.v1.helpers import ensure_role_profiles, serialize_profile
from app.database import get_db
from app.models import User
from app.schemas import ProfileUpdateRequest, SwitchRoleRequest
from app.security import get_current_user
from app.services.location_engine import resolve_city

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("")
def get_profile(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_role_profiles(db, user)
    db.commit()
    db.refresh(user)
    return serialize_profile(user)


@router.patch("")
def update_profile(
    payload: ProfileUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ensure_role_profiles(db, user)

    if payload.name is not None:
        user.name = payload.name.strip()
    if payload.phone is not None:
        user.phone = payload.phone.strip()
    if payload.preferred_language is not None:
        user.preferred_language = payload.preferred_language
    if payload.city is not None:
        city_info = resolve_city(payload.city)
        user.city = city_info.name if city_info else payload.city.strip()
        if payload.latitude is None and payload.longitude is None and city_info:
            user.latitude = city_info.latitude
            user.longitude = city_info.longitude
    if payload.latitude is not None:
        user.latitude = payload.latitude
    if payload.longitude is not None:
        user.longitude = payload.longitude

    if user.worker_profile:
        wp = user.worker_profile
        if payload.skills is not None:
            wp.skills = payload.skills.strip()
        if payload.experience_years is not None:
            wp.experience_years = payload.experience_years
        if payload.expected_wage is not None:
            wp.expected_wage = payload.expected_wage
        if payload.wage_frequency is not None:
            wp.wage_frequency = payload.wage_frequency
        if payload.availability_date is not None:
            wp.availability_date = payload.availability_date
        if payload.profile_description is not None:
            wp.profile_description = payload.profile_description.strip()

    if user.employer_profile:
        ep = user.employer_profile
        if payload.business_name is not None:
            ep.business_name = payload.business_name.strip()
        if payload.business_type is not None:
            ep.business_type = payload.business_type.strip()
        if payload.business_description is not None:
            ep.description = payload.business_description.strip()
        if payload.city is not None:
            ep.city = user.city

    db.commit()
    db.refresh(user)
    return serialize_profile(user)


@router.post("/switch-role")
def switch_role(
    payload: SwitchRoleRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user.role = payload.role
    ensure_role_profiles(db, user)
    db.commit()
    db.refresh(user)
    return serialize_profile(user)
