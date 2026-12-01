"""Job discovery, matching, creation, and lifecycle management endpoints."""

from typing import Dict, Optional, Set

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.v1.helpers import record_activity, serialize_job
from app.database import get_db
from app.models import Application, Job, SavedJob, User
from app.schemas import JobCreateRequest, JobUpdateRequest
from app.security import get_optional_user, rate_limiter, require_employer
from app.services.location_engine import resolve_city
from app.services.matching_engine import MatchPreferences, rank_jobs, score_job

router = APIRouter(prefix="/jobs", tags=["jobs"])


def _worker_context(db: Session, user: Optional[User]):
    saved_ids: Set[int] = set()
    applied_map: Dict[int, str] = {}
    if user:
        saved_ids = set(
            db.execute(select(SavedJob.job_id).where(SavedJob.worker_id == user.id)).scalars().all()
        )
        rows = db.execute(
            select(Application.job_id, Application.status).where(Application.worker_id == user.id)
        ).all()
        applied_map = {jid: st for jid, st in rows}
    return saved_ids, applied_map


@router.get("")
def list_jobs(
    category: Optional[str] = None,
    city: Optional[str] = None,
    min_wage: Optional[int] = Query(default=None, ge=0),
    employment_type: Optional[str] = None,
    start_date: Optional[str] = None,
    max_distance_km: Optional[float] = Query(default=None, gt=0),
    search: Optional[str] = None,
    sort_by: str = Query(default="relevance", pattern="^(relevance|wage|distance)$"),
    mine: bool = False,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    stmt = (
        select(Job)
        .options(selectinload(Job.employer).selectinload(User.employer_profile))
        .order_by(Job.created_at.desc(), Job.id.desc())
    )

    if mine:
        if not user or user.role != "employer":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Employer session required to list your posted jobs.",
            )
        my_jobs = db.execute(stmt.where(Job.employer_id == user.id)).scalars().all()
        total = len(my_jobs)
        start = (page - 1) * page_size
        page_items = my_jobs[start : start + page_size]
        return {
            "items": [
                serialize_job(j, db, include_applicant_count=True)
                for j in page_items
            ],
            "alternatives": [],
            "total": total,
            "page": page,
            "page_size": page_size,
        }

    all_jobs = db.execute(stmt).scalars().all()

    worker_skills = []
    worker_lat = None
    worker_lon = None
    worker_city = city
    if user and user.role == "worker":
        if not worker_city:
            worker_city = user.city
        worker_lat = user.latitude
        worker_lon = user.longitude
        if user.worker_profile and user.worker_profile.skills:
            worker_skills = [s.strip() for s in user.worker_profile.skills.split(",") if s.strip()]

    # Only hard-filter by city if user explicitly passed ?city=...
    prefs = MatchPreferences(
        category=category or None,
        city=city or None,
        latitude=worker_lat,
        longitude=worker_lon,
        max_distance_km=max_distance_km,
        min_wage=min_wage,
        skills=worker_skills,
        availability_date=start_date or None,
        employment_type=employment_type or None,
        search_text=search or None,
        sort_by=sort_by,
    )

    # For scoring location when user did not explicitly filter by city, use user's city softly
    if not prefs.city and worker_city:
        # Rank with soft city awareness by passing a copy for scoring
        soft_prefs = MatchPreferences(
            category=prefs.category,
            city=worker_city,
            latitude=worker_lat,
            longitude=worker_lon,
            max_distance_km=prefs.max_distance_km,
            min_wage=prefs.min_wage,
            skills=prefs.skills,
            availability_date=prefs.availability_date,
            employment_type=prefs.employment_type,
            search_text=prefs.search_text,
            sort_by=prefs.sort_by,
        )
        # Filter explicitly without hard city filter, then score with soft_prefs
        base_filtered = rank_jobs(all_jobs, prefs, strict_filters=True)
        scored_items = [score_job(item.job, soft_prefs) for item in base_filtered["results"]]
        if prefs.sort_by == "wage":
            scored_items.sort(key=lambda i: (-i.job.wage_amount, -i.match_score, -i.job.id))
        elif prefs.sort_by == "distance":
            scored_items.sort(
                key=lambda i: (
                    i.distance_km if i.distance_km is not None else (1.0 if i.distance_type == "city_match" else 9999.0),
                    -i.match_score,
                )
            )
        else:
            scored_items.sort(key=lambda i: (-i.match_score, i.distance_km if i.distance_km is not None else 9999.0, -i.job.id))
        ranked_bundle = {"results": scored_items, "alternatives": base_filtered["alternatives"]}
    else:
        ranked_bundle = rank_jobs(all_jobs, prefs, strict_filters=True)

    saved_ids, applied_map = _worker_context(db, user)
    results = ranked_bundle["results"]
    total = len(results)
    start = (page - 1) * page_size
    page_results = results[start : start + page_size]

    return {
        "items": [
            serialize_job(item.job, db, ranked=item, saved_job_ids=saved_ids, applied_map=applied_map)
            for item in page_results
        ],
        "alternatives": [
            serialize_job(item.job, db, ranked=item, saved_job_ids=saved_ids, applied_map=applied_map)
            for item in ranked_bundle["alternatives"]
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/{job_id}")
def get_job_detail(
    job_id: int,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    job = db.execute(
        select(Job)
        .options(selectinload(Job.employer).selectinload(User.employer_profile))
        .where(Job.id == job_id)
    ).scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    saved_ids, applied_map = _worker_context(db, user)
    prefs = MatchPreferences(
        city=user.city if user else None,
        latitude=user.latitude if user else None,
        longitude=user.longitude if user else None,
        min_wage=user.worker_profile.expected_wage if (user and user.worker_profile) else None,
        wage_frequency=user.worker_profile.wage_frequency if (user and user.worker_profile) else None,
        skills=[s.strip() for s in user.worker_profile.skills.split(",") if s.strip()]
        if (user and user.worker_profile and user.worker_profile.skills)
        else None,
        availability_date=user.worker_profile.availability_date if (user and user.worker_profile) else None,
    )
    ranked = score_job(job, prefs)

    if user:
        record_activity(db, "job_viewed", user_id=user.id, metadata={"job_id": job.id})
        db.commit()

    return serialize_job(
        job,
        db,
        ranked=ranked,
        saved_job_ids=saved_ids,
        applied_map=applied_map,
        include_applicant_count=(user is not None and user.id == job.employer_id),
    )


@router.post("", status_code=status.HTTP_201_CREATED)
def create_job(
    payload: JobCreateRequest,
    request: Request,
    user: User = Depends(require_employer),
    db: Session = Depends(get_db),
):
    rate_limiter.check(request, "post-job", limit=30, window_seconds=60)

    if payload.employer_name and user.employer_profile:
        user.employer_profile.business_name = payload.employer_name.strip()

    city_info = resolve_city(payload.city)
    city_name = city_info.name if city_info else payload.city.strip()
    lat = payload.latitude if payload.latitude is not None else (city_info.latitude if city_info else None)
    lon = payload.longitude if payload.longitude is not None else (city_info.longitude if city_info else None)

    job = Job(
        employer_id=user.id,
        title=payload.title.strip(),
        category=payload.category.strip().lower(),
        description=payload.description.strip(),
        city=city_name,
        locality=payload.locality.strip() if payload.locality else None,
        latitude=lat,
        longitude=lon,
        wage_amount=payload.wage_amount,
        wage_frequency=payload.wage_frequency,
        employment_type=payload.employment_type,
        vacancies=payload.vacancies,
        skills_required=payload.skills_required.strip(),
        experience_required=payload.experience_required.strip() if payload.experience_required else None,
        start_date=payload.start_date,
        work_start_time=payload.work_start_time,
        work_end_time=payload.work_end_time,
        contact_info=payload.contact_info.strip() if payload.contact_info else None,
        status="open",
        is_demo=False,
    )
    db.add(job)
    db.flush()
    record_activity(db, "job_posted", user_id=user.id, metadata={"job_id": job.id, "category": job.category})
    db.commit()
    db.refresh(job)
    return serialize_job(job, db, include_applicant_count=True)


def _get_owned_job(job_id: int, user: User, db: Session) -> Job:
    job = db.execute(
        select(Job)
        .options(selectinload(Job.employer).selectinload(User.employer_profile))
        .where(Job.id == job_id)
    ).scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    if job.employer_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can manage only jobs posted by your employer account.",
        )
    return job


@router.patch("/{job_id}")
def update_job(
    job_id: int,
    payload: JobUpdateRequest,
    user: User = Depends(require_employer),
    db: Session = Depends(get_db),
):
    job = _get_owned_job(job_id, user, db)
    updates = payload.model_dump(exclude_unset=True)
    if "city" in updates and updates["city"]:
        city_info = resolve_city(updates["city"])
        updates["city"] = city_info.name if city_info else updates["city"].strip()
        if "latitude" not in updates and "longitude" not in updates and city_info:
            updates["latitude"] = city_info.latitude
            updates["longitude"] = city_info.longitude

    for field_name, val in updates.items():
        setattr(job, field_name, val.strip() if isinstance(val, str) else val)

    db.commit()
    db.refresh(job)
    return serialize_job(job, db, include_applicant_count=True)


@router.post("/{job_id}/pause")
def pause_job(job_id: int, user: User = Depends(require_employer), db: Session = Depends(get_db)):
    job = _get_owned_job(job_id, user, db)
    job.status = "paused"
    db.commit()
    db.refresh(job)
    return serialize_job(job, db, include_applicant_count=True)


@router.post("/{job_id}/reopen")
def reopen_job(job_id: int, user: User = Depends(require_employer), db: Session = Depends(get_db)):
    job = _get_owned_job(job_id, user, db)
    if job.vacancies <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please update vacancies to at least 1 before reopening this job.",
        )
    job.status = "open"
    db.commit()
    db.refresh(job)
    return serialize_job(job, db, include_applicant_count=True)


@router.post("/{job_id}/close")
def close_job(job_id: int, user: User = Depends(require_employer), db: Session = Depends(get_db)):
    job = _get_owned_job(job_id, user, db)
    job.status = "closed"
    db.commit()
    db.refresh(job)
    return serialize_job(job, db, include_applicant_count=True)


@router.delete("/{job_id}")
def delete_job(job_id: int, user: User = Depends(require_employer), db: Session = Depends(get_db)):
    job = _get_owned_job(job_id, user, db)
    existing_apps = db.execute(
        select(Application.id).where(Application.job_id == job.id).limit(1)
    ).first()
    if existing_apps is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Jobs with existing applications cannot be deleted. Close the job instead.",
        )
    db.delete(job)
    db.commit()
    return {"deleted": True, "job_id": job_id}
