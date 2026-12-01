"""Unit tests for weighted job matching and location engine."""

from app.models import Job
from app.services.location_engine import evaluate_location, haversine_km
from app.services.matching_engine import MatchPreferences, rank_jobs, score_job


def _make_job(**kwargs) -> Job:
    defaults = dict(
        id=1,
        employer_id=1,
        title="Construction Helper",
        category="construction",
        description="Site helper work",
        city="Pune",
        locality="Shivajinagar",
        latitude=18.5308,
        longitude=73.8475,
        wage_amount=800,
        wage_frequency="daily",
        employment_type="daily",
        vacancies=3,
        skills_required="construction,helper",
        start_date="2026-12-01",
        status="open",
        is_demo=True,
    )
    defaults.update(kwargs)
    return Job(**defaults)


def test_haversine_distance_reasonable():
    # Pune to Shirpur approx ~280-330 km
    dist = haversine_km(18.5204, 73.8567, 21.3489, 74.8806)
    assert 290 <= dist <= 360


def test_city_match_never_fabricates_exact_distance():
    score, dist, dtype = evaluate_location(
        worker_city="Pune",
        worker_lat=None,
        worker_lon=None,
        job_city="Pune",
        job_locality="Kothrud",
        job_lat=18.5074,
        job_lon=73.8077,
    )
    assert score == 0.9
    assert dist is None
    assert dtype == "city_match"


def test_missing_preferences_are_not_penalized():
    job = _make_job(category="electrician", city="Shirpur", wage_amount=1000)
    prefs = MatchPreferences(category="electrician")
    ranked = score_job(job, prefs)
    assert ranked.match_score == 100
    assert "suitable_category" in ranked.match_reasons


def test_full_weighted_match_scoring():
    job = _make_job()
    prefs = MatchPreferences(
        category="construction",
        city="Pune",
        latitude=18.5204,
        longitude=73.8567,
        min_wage=750,
        wage_frequency="daily",
        skills=["construction", "helper"],
        availability_date="2026-12-02",
    )
    ranked = score_job(job, prefs)
    assert ranked.match_score == 100
    assert ranked.distance_km is not None
    assert "meets_wage" in ranked.match_reasons
    assert "matches_skills" in ranked.match_reasons


def test_closed_or_zero_vacancy_jobs_excluded_and_alternatives_returned():
    open_job = _make_job(id=1, category="electrician", city="Shirpur", vacancies=2, status="open")
    closed_job = _make_job(id=2, category="construction", city="Pune", vacancies=2, status="closed")
    zero_vac_job = _make_job(id=3, category="construction", city="Pune", vacancies=0, status="open")

    prefs = MatchPreferences(category="plumber", city="Nagpur")
    bundle = rank_jobs([open_job, closed_job, zero_vac_job], prefs, strict_filters=True)
    assert bundle["results"] == []
    assert len(bundle["alternatives"]) == 1
    assert bundle["alternatives"][0].job.id == 1
