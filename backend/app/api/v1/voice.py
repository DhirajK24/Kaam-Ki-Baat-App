"""Voice intent parsing, weighted matching, and local analytics endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.v1.helpers import record_activity, serialize_job
from app.api.v1.jobs import _worker_context
from app.database import get_db
from app.models import Job, User
from app.schemas import AnalyticsEventRequest, JobMatchRequest, VoiceParseRequest
from app.security import get_optional_user, rate_limiter
from app.services.ai_provider import get_ai_provider
from app.services.matching_engine import MatchPreferences, rank_jobs

router = APIRouter(tags=["voice-and-matching"])


@router.post("/voice/parse-search")
def parse_voice_search(
    payload: VoiceParseRequest,
    request: Request,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Parse multilingual worker search query into structured search filters."""
    rate_limiter.check(request, "voice-parse", limit=60, window_seconds=60)
    provider = get_ai_provider()
    parsed = provider.parse_query(
        text=payload.text,
        mode_hint="search",
        language=payload.language,
    )
    record_activity(
        db,
        "voice_search_parsed",
        user_id=user.id if user else None,
        metadata={"language": payload.language, "confidence": parsed.get("confidence")},
    )
    db.commit()
    return parsed


@router.post("/voice/parse-job")
def parse_voice_job(
    payload: VoiceParseRequest,
    request: Request,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Parse multilingual employer voice description into structured job fields."""
    rate_limiter.check(request, "voice-parse", limit=60, window_seconds=60)
    provider = get_ai_provider()
    parsed = provider.parse_query(
        text=payload.text,
        mode_hint="post_job",
        language=payload.language,
    )
    record_activity(
        db,
        "voice_job_parsed",
        user_id=user.id if user else None,
        metadata={"language": payload.language, "confidence": parsed.get("confidence")},
    )
    db.commit()
    return parsed


@router.post("/jobs/match")
def match_jobs(
    payload: JobMatchRequest,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Rank database jobs using explainable multi-factor weighted matching."""
    jobs = (
        db.execute(
            select(Job)
            .options(selectinload(Job.employer).selectinload(User.employer_profile))
            .where(Job.status == "open", Job.vacancies > 0)
        )
        .scalars()
        .all()
    )

    prefs = MatchPreferences(
        category=payload.category,
        city=payload.city or (user.city if user else None),
        latitude=payload.latitude if payload.latitude is not None else (user.latitude if user else None),
        longitude=payload.longitude if payload.longitude is not None else (user.longitude if user else None),
        max_distance_km=payload.max_distance_km,
        min_wage=payload.min_wage,
        wage_frequency=payload.wage_frequency,
        skills=payload.skills,
        availability_date=payload.availability_date,
        employment_type=payload.employment_type,
        search_text=payload.search_text,
        sort_by=payload.sort_by,
    )

    ranked_bundle = rank_jobs(jobs, prefs, strict_filters=True)
    saved_ids, applied_map = _worker_context(db, user)

    results = ranked_bundle["results"]
    total = len(results)
    start = (payload.page - 1) * payload.page_size
    page_results = results[start : start + payload.page_size]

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
        "page": payload.page,
        "page_size": payload.page_size,
    }


@router.post("/analytics/event")
def log_analytics_event(
    payload: AnalyticsEventRequest,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    """Record local prototype UX/voice telemetry events without third-party trackers."""
    allowed_events = {
        "voice_search_started",
        "voice_search_completed",
        "voice_search_failed",
        "text_search_completed",
        "job_viewed",
        "job_saved",
        "application_submitted",
        "job_posted",
        "application_accepted",
    }
    event_name = payload.event_type if payload.event_type in allowed_events else "custom_interaction"
    record_activity(db, event_name, user_id=user.id if user else None, metadata=payload.metadata)
    db.commit()
    return {"recorded": True, "event_type": event_name}
