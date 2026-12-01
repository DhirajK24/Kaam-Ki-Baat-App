"""Pydantic request and response schemas."""

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field


RoleType = Literal["worker", "employer"]
LanguageCode = Literal["hi-IN", "mr-IN", "en-IN"]
WageFrequency = Literal["daily", "monthly", "hourly"]
EmploymentType = Literal["daily", "temporary", "permanent"]
JobStatus = Literal["open", "paused", "closed"]
ApplicationStatus = Literal["applied", "under_review", "accepted", "rejected", "withdrawn"]


class DemoSessionRequest(BaseModel):
    role: RoleType = "worker"
    preferred_language: LanguageCode = "hi-IN"
    name: Optional[str] = Field(default=None, max_length=120)
    city: Optional[str] = Field(default=None, max_length=80)
    persona_user_id: Optional[int] = Field(default=None, ge=1)


class UserSummary(BaseModel):
    id: int
    role: RoleType
    name: str
    phone: Optional[str] = None
    preferred_language: str
    city: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    is_demo: bool = True


class WorkerProfileOut(BaseModel):
    skills: str = ""
    experience_years: int = 0
    expected_wage: Optional[int] = None
    wage_frequency: str = "daily"
    availability_date: Optional[str] = None
    profile_description: Optional[str] = None


class EmployerProfileOut(BaseModel):
    business_name: str
    business_type: str
    description: Optional[str] = None
    city: Optional[str] = None


class ProfileResponse(BaseModel):
    user: UserSummary
    worker_profile: Optional[WorkerProfileOut] = None
    employer_profile: Optional[EmployerProfileOut] = None


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=30)
    preferred_language: Optional[LanguageCode] = None
    city: Optional[str] = Field(default=None, max_length=80)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    # Worker fields
    skills: Optional[str] = Field(default=None, max_length=500)
    experience_years: Optional[int] = Field(default=None, ge=0, le=60)
    expected_wage: Optional[int] = Field(default=None, ge=0, le=500000)
    wage_frequency: Optional[WageFrequency] = None
    availability_date: Optional[str] = Field(default=None, max_length=30)
    profile_description: Optional[str] = Field(default=None, max_length=1000)
    # Employer fields
    business_name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    business_type: Optional[str] = Field(default=None, max_length=80)
    business_description: Optional[str] = Field(default=None, max_length=1000)


class SwitchRoleRequest(BaseModel):
    role: RoleType


class JobCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    category: str = Field(min_length=2, max_length=50)
    description: str = Field(min_length=5, max_length=2000)
    employer_name: Optional[str] = Field(default=None, max_length=150)
    city: str = Field(min_length=2, max_length=80)
    locality: Optional[str] = Field(default=None, max_length=120)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    wage_amount: int = Field(gt=0, le=500000)
    wage_frequency: WageFrequency = "daily"
    employment_type: EmploymentType = "daily"
    vacancies: int = Field(ge=1, le=500)
    skills_required: str = Field(default="", max_length=500)
    experience_required: Optional[str] = Field(default=None, max_length=80)
    start_date: Optional[str] = Field(default=None, max_length=30)
    work_start_time: Optional[str] = Field(default=None, max_length=30)
    work_end_time: Optional[str] = Field(default=None, max_length=30)
    contact_info: Optional[str] = Field(default=None, max_length=120)


class JobUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=150)
    category: Optional[str] = Field(default=None, min_length=2, max_length=50)
    description: Optional[str] = Field(default=None, min_length=5, max_length=2000)
    city: Optional[str] = Field(default=None, min_length=2, max_length=80)
    locality: Optional[str] = Field(default=None, max_length=120)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    wage_amount: Optional[int] = Field(default=None, gt=0, le=500000)
    wage_frequency: Optional[WageFrequency] = None
    employment_type: Optional[EmploymentType] = None
    vacancies: Optional[int] = Field(default=None, ge=0, le=500)
    skills_required: Optional[str] = Field(default=None, max_length=500)
    experience_required: Optional[str] = Field(default=None, max_length=80)
    start_date: Optional[str] = Field(default=None, max_length=30)
    work_start_time: Optional[str] = Field(default=None, max_length=30)
    work_end_time: Optional[str] = Field(default=None, max_length=30)
    contact_info: Optional[str] = Field(default=None, max_length=120)


class JobOut(BaseModel):
    id: int
    employer_id: int
    employer_name: str
    employer_business_type: str
    title: str
    category: str
    description: str
    city: str
    locality: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    wage_amount: int
    wage_frequency: str
    employment_type: str
    vacancies: int
    skills_required: str
    experience_required: Optional[str] = None
    start_date: Optional[str] = None
    work_start_time: Optional[str] = None
    work_end_time: Optional[str] = None
    contact_info: Optional[str] = None
    status: str
    is_demo: bool
    created_at: datetime
    updated_at: datetime
    # Dynamic worker-facing enrichments
    match_score: Optional[int] = None
    match_reasons: List[str] = Field(default_factory=list)
    factor_scores: Dict[str, float] = Field(default_factory=dict)
    distance_km: Optional[float] = None
    distance_type: Optional[str] = None
    is_saved: bool = False
    has_applied: bool = False
    application_status: Optional[str] = None
    applicant_count: Optional[int] = None


class VoiceParseRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1000)
    language: LanguageCode = "hi-IN"


class JobMatchRequest(BaseModel):
    category: Optional[str] = None
    city: Optional[str] = None
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    max_distance_km: Optional[float] = Field(default=None, gt=0, le=500)
    min_wage: Optional[int] = Field(default=None, ge=0, le=500000)
    wage_frequency: Optional[WageFrequency] = None
    skills: Optional[List[str]] = None
    availability_date: Optional[str] = None
    employment_type: Optional[EmploymentType] = None
    search_text: Optional[str] = None
    sort_by: Literal["relevance", "wage", "distance"] = "relevance"
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=50)


class ApplyJobRequest(BaseModel):
    applicant_name: Optional[str] = Field(default=None, max_length=120)
    contact_phone: Optional[str] = Field(default=None, max_length=30)
    availability_date: Optional[str] = Field(default=None, max_length=30)
    message: Optional[str] = Field(default=None, max_length=1000)


class ApplicationStatusUpdateRequest(BaseModel):
    status: Literal["under_review", "accepted", "rejected"]


class ApplicationOut(BaseModel):
    id: int
    job_id: int
    worker_id: int
    worker_name: str
    worker_city: Optional[str] = None
    worker_skills: str = ""
    worker_experience_years: int = 0
    job_title: str
    job_category: str
    job_city: str
    job_wage_amount: int
    job_wage_frequency: str
    employer_name: str
    message: Optional[str] = None
    availability_date: Optional[str] = None
    status: str
    applied_at: datetime
    updated_at: datetime


class AnalyticsEventRequest(BaseModel):
    event_type: str = Field(min_length=2, max_length=60)
    metadata: Optional[Dict[str, Any]] = None
