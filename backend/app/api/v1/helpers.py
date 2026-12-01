"""Shared serialization and activity logging helpers."""

import json
from typing import Any, Dict, Optional, Set

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    ActivityEvent,
    Application,
    EmployerProfile,
    Job,
    SavedJob,
    User,
    WorkerProfile,
)
from app.schemas import (
    ApplicationOut,
    EmployerProfileOut,
    JobOut,
    ProfileResponse,
    UserSummary,
    WorkerProfileOut,
)
from app.services.matching_engine import RankedJob


def record_activity(
    db: Session,
    event_type: str,
    user_id: Optional[int] = None,
    metadata: Optional[Dict[str, Any]] = None,
) -> None:
    """Persist lightweight non-sensitive activity event."""
    event = ActivityEvent(
        user_id=user_id,
        event_type=event_type,
        metadata_json=json.dumps(metadata, ensure_ascii=False) if metadata else None,
    )
    db.add(event)


def serialize_profile(user: User) -> ProfileResponse:
    wp = None
    if user.worker_profile:
        wp = WorkerProfileOut(
            skills=user.worker_profile.skills,
            experience_years=user.worker_profile.experience_years,
            expected_wage=user.worker_profile.expected_wage,
            wage_frequency=user.worker_profile.wage_frequency,
            availability_date=user.worker_profile.availability_date,
            profile_description=user.worker_profile.profile_description,
        )
    ep = None
    if user.employer_profile:
        ep = EmployerProfileOut(
            business_name=user.employer_profile.business_name,
            business_type=user.employer_profile.business_type,
            description=user.employer_profile.description,
            city=user.employer_profile.city,
        )
    return ProfileResponse(
        user=UserSummary(
            id=user.id,
            role=user.role,  # type: ignore[arg-type]
            name=user.name,
            phone=user.phone,
            preferred_language=user.preferred_language,
            city=user.city,
            latitude=user.latitude,
            longitude=user.longitude,
            is_demo=user.is_demo,
        ),
        worker_profile=wp,
        employer_profile=ep,
    )


def serialize_job(
    job: Job,
    db: Session,
    ranked: Optional[RankedJob] = None,
    saved_job_ids: Optional[Set[int]] = None,
    applied_map: Optional[Dict[int, str]] = None,
    include_applicant_count: bool = False,
) -> JobOut:
    emp_profile = job.employer.employer_profile if job.employer else None
    employer_name = (
        emp_profile.business_name
        if emp_profile
        else (job.employer.name if job.employer else "Local Employer")
    )
    employer_type = emp_profile.business_type if emp_profile else "Local Business"

    applicant_count = None
    if include_applicant_count:
        applicant_count = (
            db.execute(select(func.count(Application.id)).where(Application.job_id == job.id)).scalar()
            or 0
        )

    return JobOut(
        id=job.id,
        employer_id=job.employer_id,
        employer_name=employer_name,
        employer_business_type=employer_type,
        title=job.title,
        category=job.category,
        description=job.description,
        city=job.city,
        locality=job.locality,
        latitude=job.latitude,
        longitude=job.longitude,
        wage_amount=job.wage_amount,
        wage_frequency=job.wage_frequency,
        employment_type=job.employment_type,
        vacancies=job.vacancies,
        skills_required=job.skills_required,
        experience_required=job.experience_required,
        start_date=job.start_date,
        work_start_time=job.work_start_time,
        work_end_time=job.work_end_time,
        contact_info=job.contact_info,
        status=job.status,
        is_demo=job.is_demo,
        created_at=job.created_at,
        updated_at=job.updated_at,
        match_score=ranked.match_score if ranked else None,
        match_reasons=ranked.match_reasons if ranked else [],
        factor_scores=ranked.factor_scores if ranked else {},
        distance_km=ranked.distance_km if ranked else None,
        distance_type=ranked.distance_type if ranked else None,
        is_saved=job.id in saved_job_ids if saved_job_ids is not None else False,
        has_applied=(job.id in applied_map) if applied_map is not None else False,
        application_status=applied_map.get(job.id) if applied_map is not None else None,
        applicant_count=applicant_count,
    )


def serialize_application(app_obj: Application) -> ApplicationOut:
    worker = app_obj.worker
    wp = worker.worker_profile if worker else None
    job = app_obj.job
    emp_profile = job.employer.employer_profile if job and job.employer else None
    employer_name = (
        emp_profile.business_name
        if emp_profile
        else (job.employer.name if job and job.employer else "Local Employer")
    )
    return ApplicationOut(
        id=app_obj.id,
        job_id=app_obj.job_id,
        worker_id=app_obj.worker_id,
        worker_name=worker.name if worker else "Worker",
        worker_city=worker.city if worker else None,
        worker_skills=wp.skills if wp else "",
        worker_experience_years=wp.experience_years if wp else 0,
        job_title=job.title if job else "",
        job_category=job.category if job else "",
        job_city=job.city if job else "",
        job_wage_amount=job.wage_amount if job else 0,
        job_wage_frequency=job.job_wage_frequency if hasattr(job, "job_wage_frequency") else (job.wage_frequency if job else "daily"),
        employer_name=employer_name,
        message=app_obj.message,
        availability_date=app_obj.availability_date,
        status=app_obj.status,
        applied_at=app_obj.applied_at,
        updated_at=app_obj.updated_at,
    )


def ensure_role_profiles(db: Session, user: User) -> None:
    """Create missing worker/employer profile rows when switching roles."""
    if user.role == "worker" and not user.worker_profile:
        wp = WorkerProfile(
            user_id=user.id,
            skills="",
            experience_years=0,
            wage_frequency="daily",
        )
        db.add(wp)
        db.flush()
    elif user.role == "employer" and not user.employer_profile:
        ep = EmployerProfile(
            user_id=user.id,
            business_name=f"{user.name} Works (Demo)",
            business_type="Local Business",
            city=user.city or "Pune",
        )
        db.add(ep)
        db.flush()
