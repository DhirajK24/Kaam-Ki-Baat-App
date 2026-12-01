"""Job application and employer applicant-review endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.v1.helpers import record_activity, serialize_application
from app.database import get_db
from app.models import Application, Job, User
from app.schemas import ApplicationStatusUpdateRequest, ApplyJobRequest
from app.security import rate_limiter, require_employer, require_worker

router = APIRouter(tags=["applications"])


@router.post("/jobs/{job_id}/apply", status_code=status.HTTP_201_CREATED)
def apply_for_job(
    job_id: int,
    payload: ApplyJobRequest,
    request: Request,
    user: User = Depends(require_worker),
    db: Session = Depends(get_db),
):
    rate_limiter.check(request, "apply-job", limit=30, window_seconds=60)

    job = db.execute(
        select(Job)
        .options(selectinload(Job.employer).selectinload(User.employer_profile))
        .where(Job.id == job_id)
    ).scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    if job.status != "open" or job.vacancies <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This job is no longer accepting applications.",
        )

    existing = db.execute(
        select(Application).where(
            Application.job_id == job_id,
            Application.worker_id == user.id,
        )
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already applied for this job.",
        )

    if payload.applicant_name and payload.applicant_name.strip():
        user.name = payload.applicant_name.strip()
    if payload.contact_phone and payload.contact_phone.strip():
        user.phone = payload.contact_phone.strip()

    app_obj = Application(
        job_id=job.id,
        worker_id=user.id,
        message=payload.message.strip() if payload.message else None,
        availability_date=payload.availability_date,
        status="applied",
    )
    db.add(app_obj)
    db.flush()
    record_activity(db, "application_submitted", user_id=user.id, metadata={"job_id": job.id})
    db.commit()
    db.refresh(app_obj)

    loaded = db.execute(
        select(Application)
        .options(
            selectinload(Application.worker).selectinload(User.worker_profile),
            selectinload(Application.job).selectinload(Job.employer).selectinload(User.employer_profile),
        )
        .where(Application.id == app_obj.id)
    ).scalar_one()
    return serialize_application(loaded)


@router.get("/applications")
def list_my_applications(
    user: User = Depends(require_worker),
    db: Session = Depends(get_db),
):
    apps = (
        db.execute(
            select(Application)
            .options(
                selectinload(Application.worker).selectinload(User.worker_profile),
                selectinload(Application.job).selectinload(Job.employer).selectinload(User.employer_profile),
            )
            .where(Application.worker_id == user.id)
            .order_by(Application.applied_at.desc(), Application.id.desc())
        )
        .scalars()
        .all()
    )
    return {"items": [serialize_application(a) for a in apps]}


@router.get("/employer/jobs/{job_id}/applications")
def list_job_applicants(
    job_id: int,
    user: User = Depends(require_employer),
    db: Session = Depends(get_db),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    if job.employer_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot view applicants for another employer's job.",
        )

    apps = (
        db.execute(
            select(Application)
            .options(
                selectinload(Application.worker).selectinload(User.worker_profile),
                selectinload(Application.job).selectinload(Job.employer).selectinload(User.employer_profile),
            )
            .where(Application.job_id == job_id)
            .order_by(Application.applied_at.desc(), Application.id.desc())
        )
        .scalars()
        .all()
    )
    return {"items": [serialize_application(a) for a in apps]}


@router.patch("/applications/{application_id}/status")
def update_application_status(
    application_id: int,
    payload: ApplicationStatusUpdateRequest,
    user: User = Depends(require_employer),
    db: Session = Depends(get_db),
):
    app_obj = db.execute(
        select(Application)
        .options(
            selectinload(Application.worker).selectinload(User.worker_profile),
            selectinload(Application.job).selectinload(Job.employer).selectinload(User.employer_profile),
        )
        .where(Application.id == application_id)
    ).scalar_one_or_none()
    if not app_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")
    if app_obj.job.employer_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot modify applications for another employer's job.",
        )
    if app_obj.status == "withdrawn":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Worker has already withdrawn this application.",
        )

    previous_status = app_obj.status
    new_status = payload.status

    if new_status == "accepted" and previous_status != "accepted":
        job = db.get(Job, app_obj.job_id)
        if not job or job.vacancies <= 0:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="No open vacancies remain for this job.",
            )
        job.vacancies -= 1
        if job.vacancies == 0:
            job.status = "closed"
        record_activity(
            db,
            "application_accepted",
            user_id=user.id,
            metadata={"application_id": app_obj.id, "job_id": job.id},
        )
    elif previous_status == "accepted" and new_status != "accepted":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An accepted application cannot be reverted to another status.",
        )

    app_obj.status = new_status
    db.commit()
    db.refresh(app_obj)
    return serialize_application(app_obj)


@router.post("/applications/{application_id}/withdraw")
def withdraw_application(
    application_id: int,
    user: User = Depends(require_worker),
    db: Session = Depends(get_db),
):
    app_obj = db.execute(
        select(Application)
        .options(
            selectinload(Application.worker).selectinload(User.worker_profile),
            selectinload(Application.job).selectinload(Job.employer).selectinload(User.employer_profile),
        )
        .where(Application.id == application_id)
    ).scalar_one_or_none()
    if not app_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found.")
    if app_obj.worker_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can withdraw only your own applications.",
        )
    if app_obj.status in ("accepted", "rejected", "withdrawn"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot withdraw application in '{app_obj.status}' status.",
        )

    app_obj.status = "withdrawn"
    db.commit()
    db.refresh(app_obj)
    return serialize_application(app_obj)
