"""Explainable weighted job matching engine."""

from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Sequence

from app.models import Job
from app.services.location_engine import evaluate_location

# Canonical weights summing to 1.00
WEIGHT_CATEGORY = 0.35
WEIGHT_LOCATION = 0.25
WEIGHT_WAGE = 0.20
WEIGHT_SKILLS = 0.10
WEIGHT_AVAILABILITY = 0.10


@dataclass
class MatchPreferences:
    category: Optional[str] = None
    city: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    max_distance_km: Optional[float] = None
    min_wage: Optional[int] = None
    wage_frequency: Optional[str] = None
    skills: Optional[List[str]] = None
    availability_date: Optional[str] = None
    employment_type: Optional[str] = None
    search_text: Optional[str] = None
    sort_by: str = "relevance"  # relevance | wage | distance


@dataclass
class RankedJob:
    job: Job
    match_score: int
    match_reasons: List[str]
    factor_scores: Dict[str, float]
    distance_km: Optional[float]
    distance_type: str


def _normalize_wage_for_comparison(amount: int, freq: str, target_freq: Optional[str]) -> float:
    """Convert daily/monthly/hourly to comparable daily equivalent when needed."""
    if not target_freq or freq == target_freq:
        return float(amount)
    to_daily = {
        "daily": 1.0,
        "monthly": 1.0 / 26.0,
        "hourly": 8.0,
    }
    daily_val = amount * to_daily.get(freq, 1.0)
    from_daily = {
        "daily": 1.0,
        "monthly": 26.0,
        "hourly": 1.0 / 8.0,
    }
    return daily_val * from_daily.get(target_freq, 1.0)


def score_job(job: Job, prefs: MatchPreferences) -> RankedJob:
    """
    Calculate an explainable 0-100 match score for a single job.
    Excludes missing preferences from the denominator so users aren't penalized.
    """
    weighted_total = 0.0
    active_weights = 0.0
    factor_scores: Dict[str, float] = {}
    reasons: List[str] = []

    # 1. Category relevance (35%)
    if prefs.category:
        active_weights += WEIGHT_CATEGORY
        if job.category == prefs.category:
            cat_score = 1.0
            reasons.append("suitable_category")
        elif prefs.category in (job.skills_required or "").lower() or prefs.category in job.title.lower():
            cat_score = 0.7
            reasons.append("related_category")
        else:
            cat_score = 0.1
        factor_scores["category"] = cat_score
        weighted_total += cat_score * WEIGHT_CATEGORY

    # 2. Location proximity (25%)
    loc_score, distance_km, distance_type = evaluate_location(
        worker_city=prefs.city,
        worker_lat=prefs.latitude,
        worker_lon=prefs.longitude,
        job_city=job.city,
        job_locality=job.locality,
        job_lat=job.latitude,
        job_lon=job.longitude,
    )
    if loc_score is not None:
        active_weights += WEIGHT_LOCATION
        factor_scores["location"] = loc_score
        weighted_total += loc_score * WEIGHT_LOCATION
        if distance_type == "exact_coords" and distance_km is not None and distance_km <= 10.0:
            reasons.append("nearby_location")
        elif distance_type == "city_match" or loc_score >= 0.8:
            reasons.append("selected_city")

    # 3. Wage preference (20%)
    if prefs.min_wage and prefs.min_wage > 0:
        active_weights += WEIGHT_WAGE
        comparable_wage = _normalize_wage_for_comparison(job.wage_amount, job.wage_frequency, prefs.wage_frequency)
        if comparable_wage >= prefs.min_wage:
            wage_score = 1.0
            reasons.append("meets_wage")
        elif comparable_wage >= prefs.min_wage * 0.85:
            wage_score = 0.65
        else:
            wage_score = max(0.1, comparable_wage / prefs.min_wage * 0.5)
        factor_scores["wage"] = round(wage_score, 2)
        weighted_total += wage_score * WEIGHT_WAGE

    # 4. Skill match (10%)
    clean_skills = [s.strip().lower() for s in (prefs.skills or []) if s and s.strip()]
    if clean_skills:
        active_weights += WEIGHT_SKILLS
        job_skills_blob = f"{job.skills_required} {job.title} {job.category} {job.description}".lower()
        hits = sum(1 for sk in clean_skills if sk in job_skills_blob)
        skill_score = min(1.0, hits / len(clean_skills))
        if hits > 0:
            reasons.append("matches_skills")
        factor_scores["skills"] = round(skill_score, 2)
        weighted_total += skill_score * WEIGHT_SKILLS

    # 5. Availability (10%)
    if prefs.availability_date:
        active_weights += WEIGHT_AVAILABILITY
        if not job.start_date or job.start_date <= prefs.availability_date:
            avail_score = 1.0
            reasons.append("available_from_date")
        else:
            avail_score = 0.5
        factor_scores["availability"] = avail_score
        weighted_total += avail_score * WEIGHT_AVAILABILITY

    # Text query boost if provided without explicit category
    if prefs.search_text and not prefs.category:
        q = prefs.search_text.strip().lower()
        haystack = f"{job.title} {job.description} {job.city} {job.locality or ''} {job.skills_required}".lower()
        if q and q in haystack:
            weighted_total += 0.25
            active_weights += 0.25
            reasons.append("matches_search")

    if active_weights > 0:
        final_score = int(round((weighted_total / active_weights) * 100))
    else:
        final_score = 75

    final_score = max(0, min(100, final_score))
    if not reasons:
        reasons.append("open_vacancy")

    return RankedJob(
        job=job,
        match_score=final_score,
        match_reasons=reasons,
        factor_scores=factor_scores,
        distance_km=distance_km,
        distance_type=distance_type,
    )


def rank_jobs(
    jobs: Sequence[Job],
    prefs: MatchPreferences,
    strict_filters: bool = True,
) -> Dict[str, Any]:
    """
    Filter open jobs with vacancies > 0, apply explicit filters, score, and rank.
    Returns both matched results and fallback alternatives when strict results are empty.
    """
    open_jobs = [j for j in jobs if j.status == "open" and j.vacancies > 0]

    filtered: List[Job] = []
    for job in open_jobs:
        if strict_filters:
            if prefs.category and job.category != prefs.category:
                continue
            if prefs.city and prefs.city.strip().lower() != job.city.strip().lower():
                continue
            if prefs.employment_type and job.employment_type != prefs.employment_type:
                continue
            if prefs.min_wage and prefs.min_wage > 0:
                comp = _normalize_wage_for_comparison(job.wage_amount, job.wage_frequency, prefs.wage_frequency)
                if comp < prefs.min_wage:
                    continue
            if prefs.availability_date and job.start_date and job.start_date > prefs.availability_date:
                continue
            if prefs.search_text:
                q = prefs.search_text.strip().lower()
                blob = f"{job.title} {job.category} {job.description} {job.city} {job.locality or ''} {job.skills_required}".lower()
                if q and q not in blob:
                    continue
        filtered.append(job)

    scored = [score_job(job, prefs) for job in filtered]

    if prefs.max_distance_km is not None and strict_filters:
        scored = [
            item
            for item in scored
            if item.distance_km is None or item.distance_km <= prefs.max_distance_km
        ]

    def _sort_key(item: RankedJob):
        if prefs.sort_by == "wage":
            daily_eq = _normalize_wage_for_comparison(item.job.wage_amount, item.job.wage_frequency, "daily")
            return (-daily_eq, -item.match_score, -item.job.id)
        if prefs.sort_by == "distance":
            dist = item.distance_km if item.distance_km is not None else (1.0 if item.distance_type == "city_match" else 9999.0)
            return (dist, -item.match_score, -item.job.id)
        return (-item.match_score, item.distance_km if item.distance_km is not None else 9999.0, -item.job.id)

    scored.sort(key=_sort_key)

    alternatives: List[RankedJob] = []
    if not scored and open_jobs:
        # Soft-rank all open jobs without hard filters
        soft_scored = [score_job(job, prefs) for job in open_jobs]
        soft_scored.sort(key=lambda item: (-item.match_score, -item.job.id))
        alternatives = soft_scored[:5]

    return {
        "results": scored,
        "alternatives": alternatives,
    }
