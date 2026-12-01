"""Database-backed Worker and Employer dashboard endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.api.v1.helpers import serialize_application, serialize_job
from app.api.v1.jobs import _worker_context
from app.database import get_db
from app.models import ActivityEvent, Application, Job, SavedJob, User
from app.security import require_employer, require_worker
from app.services.matching_engine import MatchPreferences, rank_jobs

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/worker")
def worker_dashboard(
    user: User = Depends(require_worker),
    db: Session = Depends(get_db),
):
    open_jobs = (
        db.execute(
            select(Job)
            .options(selectinload(Job.employer).selectinload(User.employer_profile))
            .where(Job.status == "open", Job.vacancies > 0)
            .order_by(Job.created_at.desc(), Job.id.desc())
        )
        .scalars()
        .all()
    )

    skills = (
        [s.strip() for s in user.worker_profile.skills.split(",") if s.strip()]
        if user.worker_profile and user.worker_profile.skills
        else None
    )
    prefs = MatchPreferences(
        city=user.city,
        latitude=user.latitude,
        longitude=user.longitude,
        min_wage=user.worker_profile.expected_wage if user.worker_profile else None,
        wage_frequency=user.worker_profile.wage_frequency if user.worker_profile else None,
        skills=skills,
        availability_date=user.worker_profile.availability_date if user.worker_profile else None,
    )
    ranked = rank_jobs(open_jobs, prefs, strict_filters=False)["results"][:6]
    saved_ids, applied_map = _worker_context(db, user)

    total_applications = (
        db.execute(select(func.count(Application.id)).where(Application.worker_id == user.id)).scalar() or 0
    )
    accepted_applications = (
        db.execute(
            select(func.count(Application.id)).where(
                Application.worker_id == user.id, Application.status == "accepted"
            )
        ).scalar()
        or 0
    )
    saved_count = (
        db.execute(select(func.count(SavedJob.id)).where(SavedJob.worker_id == user.id)).scalar() or 0
    )

    return {
        "stats": {
            "open_jobs_total": len(open_jobs),
            "applications_count": total_applications,
            "accepted_count": accepted_applications,
            "saved_count": saved_count,
        },
        "recommended_jobs": [
            serialize_job(item.job, db, ranked=item, saved_job_ids=saved_ids, applied_map=applied_map)
            for item in ranked
        ],
    }


@router.get("/employer")
def employer_dashboard(
    user: User = Depends(require_employer),
    db: Session = Depends(get_db),
):
    my_jobs = (
        db.execute(
            select(Job)
            .options(selectinload(Job.employer).selectinload(User.employer_profile))
            .where(Job.employer_id == user.id)
            .order_by(Job.created_at.desc(), Job.id.desc())
        )
        .scalars()
        .all()
    )
    job_ids = [j.id for j in my_jobs]

    active_jobs_count = sum(1 for j in my_jobs if j.status == "open")

    recent_apps = []
    total_apps = 0
    pending_apps = 0
    if job_ids:
        all_apps = (
            db.execute(
                select(Application)
                .options(
                    selectinload(Application.worker).selectinload(User.worker_profile),
                    selectinload(Application.job).selectinload(Job.employer).selectinload(User.employer_profile),
                )
                .where(Application.job_id.in_(job_ids))
                .order_by(Application.applied_at.desc(), Application.id.desc())
            )
            .scalars()
            .all()
        )
        total_apps = len(all_apps)
        pending_apps = sum(1 for a in all_apps if a.status in ("applied", "under_review"))
        recent_apps = all_apps[:10]

    voice_events_count = (
        db.execute(
            select(func.count(ActivityEvent.id)).where(
                ActivityEvent.event_type.in_(["voice_search_completed", "voice_search_parsed", "voice_job_parsed"])
            )
        ).scalar()
        or 0
    )

    return {
        "stats": {
            "active_jobs": active_jobs_count,
            "total_jobs": len(my_jobs),
            "total_applications": total_apps,
            "pending_applications": pending_apps,
            "voice_interactions_recorded": voice_events_count,
        },
        "recent_jobs": [
            serialize_job(j, db, include_applicant_count=True)
            for j in my_jobs[:5]
        ],
        "recent_applications": [serialize_application(a) for a in recent_apps],
    }
