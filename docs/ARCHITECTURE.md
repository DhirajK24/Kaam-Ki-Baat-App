# KaamKiBaat Architecture

## System Overview

KaamKiBaat uses a clean, single-origin web architecture designed for reliability on low-cost mobile devices and zero-key hackathon execution.

```text
Mobile / Web Browser (React + TS + Vite + Tailwind + PWA)
  ├── Web Speech API (SpeechRecognition)  --> Live STT (HI / MR / EN)
  ├── Web Speech Synthesis API            --> Read-Aloud TTS
  └── HTTP /api/v1/* (Same Origin :3000)
          │
          ▼
Nginx Reverse Proxy (Port 3000)
  ├── Serves Static Built SPA (/usr/share/nginx/html)
  └── Proxies /api/* --> FastAPI Backend (:8000)
                              │
                              ├── Security & Rate Limiter (HttpOnly Cookie, Origin Check)
                              ├── Multilingual Intent Engine (HI / MR / EN / Mixed)
                              ├── Weighted Job Matcher (35/25/20/10/10 + Haversine)
                              ├── AI Provider Abstraction (Local default, optional Gemini)
                              └── SQLAlchemy ORM --> SQLite (/data/kaamkibaat.db)
```

## Key Architectural Decisions

1. **Single-Origin Reverse Proxy (`Nginx`):**
   - Exposes `http://localhost:3000` with zero CORS complications or hardcoded backend URLs in the browser.
2. **Key-Free Local-First Intelligence:**
   - Multilingual intent extraction (`backend/app/services/intent_engine.py`) and explainable weighted job matching (`backend/app/services/matching_engine.py`) run purely in Python without external APIs.
   - `OptionalGeminiProvider` is strictly opt-in via `AI_PROVIDER=gemini` and `GEMINI_API_KEY`, validated against a strict Pydantic schema with automatic fallback to `LocalRuleBasedProvider`.
3. **Explainable Matching Engine:**
   - Factors: Category (35%), Location (25%), Wage (20%), Skills (10%), Availability (10%).
   - Missing preferences are excluded from the weight denominator so workers with minimal profiles are never penalized.
   - Haversine distance is computed only when both worker and job coordinates exist; city-level matches never display fabricated kilometer distances.
4. **Isolated Demo Sessions & Server-Side Authorization:**
   - Demo sessions issue HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` cookies (`kaamkibaat_session`).
   - Role checks (`worker` vs `employer`) and resource ownership (`job.employer_id == current_user.id`) are enforced on the backend.
5. **Transactional Vacancy Integrity:**
   - Accepting an application checks `job.vacancies > 0`, decrements `vacancies`, and automatically marks the job `closed` when `vacancies` reaches `0`.
6. **PWA Offline Shell:**
   - `frontend/public/sw.js` caches the static app shell and public `GET /api/v1/jobs` responses only; mutating or personal endpoints remain network-only and offline users see an explicit stale-data/offline banner.
