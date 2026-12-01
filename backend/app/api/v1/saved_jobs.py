"""Worker saved-jobs endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.v1.helpers import record_activity, serialize_job
from app.api.v1.jobs import _worker_context
from app.database import get_db
from app.models import Job, SavedJob, User
from app.security import require_worker

router = APIRouter(prefix="/saved-jobs", tags=["saved-jobs"])


@router.get("")
def list_saved_jobs(
    user: User = Depends(require_worker),
    db: Session = Depends(get_db),
):
    saved_rows = (
        db.execute(
            select(SavedJob)
            .options(
                selectinload(SavedJob.job)
                .selectinload(Job.employer)
                .selectinload(User.employer_profile)
            )
            .where(SavedJob.worker_id == user.id)
            .order_by(SavedJob.created_at.desc(), SavedJob.id.desc())
        )
        .scalars()
        .all()
    )
    saved_ids, applied_map = _worker_context(db, user)
    return {
        "items": [
            serialize_job(row.job, db, saved_job_ids=saved_ids, applied_map=applied_map)
            for row in saved_rows
            if row.job is not None
        ]
    }


@router.post("/{job_id}", status_code=status.HTTP_201_CREATED)
def save_job(
    job_id: int,
    user: User = Depends(require_worker),
    db: Session = Depends(get_db),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")

    existing = db.execute(
        select(SavedJob).where(SavedJob.worker_id == user.id, SavedJob.job_id == job_id)
    ).scalar_one_or_none()
    if not existing:
        db.add(SavedJob(worker_id=user.id, job_id=job_id))
        record_activity(db, "job_saved", user_id=user.id, metadata={"job_id": job_id})
        db.commit()
    return {"saved": True, "job_id": job_id}


@router.delete("/{job_id}")
def unsave_job(
    job_id: int,
    user: User = Depends(require_worker),
    db: Session = Depends(get_db),
):
    existing = db.execute(
        select(SavedJob).where(SavedJob.worker_id == user.id, SavedJob.job_id == job_id)
    ).scalar_one_or_none()
    if existing:
        db.delete(existing)
        db.commit()
    return {"saved": False, "job_id": job_id}
