"""Unit tests for multilingual intent extraction engine."""

from datetime import date, timedelta

from app.services.intent_engine import extract_intent


def test_hindi_worker_search_pune_construction():
    res = extract_intent("मुझे पुणे में मजदूरी का काम चाहिए।", mode_hint="search", language="hi-IN")
    assert res.intent == "search_jobs"
    assert res.extracted["category"] == "construction"
    assert res.extracted["city"] == "Pune"
    assert res.confidence >= 0.7


def test_marathi_worker_search_shirpur_electrician():
    res = extract_intent("मला शिरपूरमध्ये इलेक्ट्रिशियनचे काम पाहिजे.", mode_hint="search", language="mr-IN")
    assert res.intent == "search_jobs"
    assert res.extracted["category"] == "electrician"
    assert res.extracted["city"] == "Shirpur"


def test_english_worker_search_near_me():
    res = extract_intent("Find construction work near me.", mode_hint="search", language="en-IN")
    assert res.extracted["category"] == "construction"
    assert res.extracted["near_me"] is True


def test_hindi_wage_extraction_daily():
    res = extract_intent("मुझे 700 रुपये रोज का काम चाहिए।", mode_hint="search", language="hi-IN")
    assert res.extracted["min_wage"] == 700
    assert res.extracted["wage_frequency"] == "daily"


def test_marathi_tomorrow_availability():
    res = extract_intent("मला उद्यापासून काम पाहिजे.", mode_hint="search", language="mr-IN")
    expected = (date.today() + timedelta(days=1)).isoformat()
    assert res.extracted["availability_date"] == expected


def test_mixed_language_and_devanagari_numerals():
    res = extract_intent("Pune me ८५० rs daily painter kaam chahiye", mode_hint="search", language="hi-IN")
    assert res.extracted["city"] == "Pune"
    assert res.extracted["min_wage"] == 850
    assert res.extracted["category"] == "painter"
    assert res.extracted["wage_frequency"] == "daily"


def test_employer_voice_job_posting_hindi():
    text = "मुझे पुणे में तीन मजदूर चाहिए। रोज 800 रुपये दूंगा। सुबह 9 बजे से शाम 6 बजे तक काम है।"
    res = extract_intent(text, mode_hint="post_job", language="hi-IN")
    assert res.intent == "post_job"
    assert res.extracted["category"] == "construction"
    assert res.extracted["title"] == "Construction Worker"
    assert res.extracted["city"] == "Pune"
    assert res.extracted["vacancies"] == 3
    assert res.extracted["wage_amount"] == 800
    assert res.extracted["wage_frequency"] == "daily"
    assert res.extracted["work_start_time"] == "09:00 AM"
    assert res.extracted["work_end_time"] == "06:00 PM"
    assert res.extracted["employment_type"] == "daily"
    assert res.missing_fields == []


def test_employer_voice_never_invents_missing_wage():
    res = extract_intent("Shirpur me electrician chahiye", mode_hint="post_job", language="hi-IN")
    assert res.extracted["category"] == "electrician"
    assert res.extracted["city"] == "Shirpur"
    assert res.extracted["wage_amount"] is None
    assert "wage_amount" in res.missing_fields
