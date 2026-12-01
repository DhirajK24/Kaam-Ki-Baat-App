"""Aggregate v1 API router."""

from fastapi import APIRouter

from app.api.v1 import (
    applications,
    auth,
    dashboard,
    jobs,
    profile,
    saved_jobs,
    system,
    voice,
)

api_v1_router = APIRouter(prefix="/api/v1")
api_v1_router.include_router(system.router)
api_v1_router.include_router(auth.router)
api_v1_router.include_router(profile.router)
api_v1_router.include_router(jobs.router)
api_v1_router.include_router(voice.router)
api_v1_router.include_router(applications.router)
api_v1_router.include_router(saved_jobs.router)
api_v1_router.include_router(dashboard.router)
