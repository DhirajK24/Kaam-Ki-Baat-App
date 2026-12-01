"""Optional AI provider abstraction with strict local rule-based fallback."""

from abc import ABC, abstractmethod
import json
from typing import Any, Dict, Optional

import httpx
from pydantic import BaseModel, Field

from app.config import get_settings
from app.services.intent_engine import extract_intent


class AIExtractionEnvelope(BaseModel):
    category: Optional[str] = None
    title: Optional[str] = None
    city: Optional[str] = None
    wage_amount: Optional[int] = Field(default=None, ge=0)
    wage_frequency: Optional[str] = None
    vacancies: Optional[int] = Field(default=None, ge=1)
    work_start_time: Optional[str] = None
    work_end_time: Optional[str] = None
    employment_type: Optional[str] = None


class BaseAIProvider(ABC):
    name: str = "local"

    @abstractmethod
    def parse_query(self, text: str, mode_hint: str, language: str) -> Dict[str, Any]:
        """Parse search or job posting query into structured fields."""


class LocalRuleBasedProvider(BaseAIProvider):
    name = "local"

    def parse_query(self, text: str, mode_hint: str, language: str) -> Dict[str, Any]:
        res = extract_intent(text=text, mode_hint=mode_hint, language=language).to_dict()
        res["provider_used"] = self.name
        res["ai_status"] = "local_active"
        return res


class OptionalGeminiProvider(BaseAIProvider):
    name = "gemini"

    def __init__(self, api_key: str) -> None:
        self.api_key = api_key
        self._fallback = LocalRuleBasedProvider()

    def parse_query(self, text: str, mode_hint: str, language: str) -> Dict[str, Any]:
        local_result = self._fallback.parse_query(text=text, mode_hint=mode_hint, language=language)
        if not self.api_key:
            local_result["ai_status"] = "fallback_no_key"
            return local_result

        prompt = (
            "Extract job fields as strict JSON with keys: category, title, city, wage_amount (int|null), "
            "wage_frequency (daily|monthly|hourly|null), vacancies (int|null), work_start_time, work_end_time, "
            "employment_type (daily|temporary|permanent|null). Do not invent missing values. Input: "
            + text
        )
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"gemini-2.0-flash:generateContent?key={self.api_key}"
        )
        try:
            with httpx.Client(timeout=4.0) as client:
                resp = client.post(
                    url,
                    json={
                        "contents": [{"parts": [{"text": prompt}]}],
                        "generationConfig": {"responseMimeType": "application/json"},
                    },
                )
                resp.raise_for_status()
                payload = resp.json()
                raw_text = payload["candidates"][0]["content"]["parts"][0]["text"]
                parsed = AIExtractionEnvelope.model_validate(json.loads(raw_text))
                merged = dict(local_result["extracted"])
                for field_name, val in parsed.model_dump().items():
                    if val is not None and not merged.get(field_name):
                        merged[field_name] = val
                local_result["extracted"] = merged
                local_result["provider_used"] = "gemini+local"
                local_result["ai_status"] = "gemini_active"
                return local_result
        except Exception:
            local_result["ai_status"] = "fallback_unavailable"
            return local_result


def get_ai_provider() -> BaseAIProvider:
    settings = get_settings()
    if settings.ai_provider.lower() == "gemini" and settings.gemini_api_key:
        return OptionalGeminiProvider(settings.gemini_api_key)
    return LocalRuleBasedProvider()
