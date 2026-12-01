# KaamKiBaat — Voice-First Gig & Daily-Wage Job Discovery

**Speak. Find Work. Earn.** | **बोलो। काम पाओ। कमाओ।**

KaamKiBaat is a voice-first, multilingual job discovery and local hiring platform built for India's daily-wage and informal workforce (Round 2 — Scaler × Wispr Flow Hackathon). Workers speak naturally in **Hindi (`hi-IN`)**, **Marathi (`mr-IN`)**, or **English (`en-IN`)** to find nearby work, listen to job details read aloud, and apply in seconds without resumes or complex English forms.

---

## Problem Statement

Millions of informal workers in India depend on physical labour nakas, contractors, and word of mouth to find daily work. Conventional job portals create high barriers by requiring English literacy, typing skills, resumes, and multi-step registration forms.

## Solution

KaamKiBaat flips the interface from text-first forms to **voice-first conversation with universal text fallback**:
- **Multilingual Voice Search (`hi-IN`, `mr-IN`, `en-IN`)** powered by the browser Web Speech API with live interim transcripts, editable confirmation, and manual text/category fallback on every screen.
- **Zero-Key Multilingual Intent Engine:** Deterministic Python extractor supporting English, Hindi, Marathi, Hinglish, and Devanagari numerals (`८००` → `800`) without mandatory paid AI keys.
- **Explainable Smart Job Matching:** Weighted multi-factor scoring (Category 35%, Location 25%, Wage 20%, Skills 10%, Availability 10%) with Haversine distance when coordinates exist and dynamic weight normalization when preferences are omitted.
- **Read-Aloud Job Cards:** Browser Speech Synthesis (`Listen`) reads job titles, wages, locations, and descriptions aloud, with clear notices if a regional OS voice is unavailable.
- **Voice-Based Employer Posting:** Employers describe a job naturally (e.g., *"मुझे पुणे में तीन मजदूर चाहिए। रोज 800 रुपये दूंगा। सुबह 9 बजे से शाम 6 बजे तक काम है।"*) and review an auto-structured form where missing fields are highlighted rather than invented.
- **Closed-Loop Hiring Workflow:** Workers apply without duplicates; employers review, accept, or reject applicants with transactional vacancy updates reflected immediately in the worker's application status.

---

## Architecture

```text
Mobile / Web Browser (React + TypeScript + Vite + Tailwind PWA)
  ├── Web Speech API (STT) & Speech Synthesis API (TTS)
  └── Same-Origin HTTP (/api/v1/*)
          │
          ▼
Nginx Reverse Proxy (Port 3000)
  ├── Serves built SPA & PWA offline shell
  └── Proxies /api/* --> FastAPI Backend (Port 8000)
                              ├── Signed HttpOnly Cookie Sessions & Rate Limiter
                              ├── Multilingual Intent Engine (EN / HI / MR / Mixed)
                              ├── Explainable Weighted Job Matcher + Haversine
                              ├── Optional AI Provider (Local default / Gemini opt-in)
                              └── SQLAlchemy ORM --> Persistent SQLite (/data/kaamkibaat.db)
```

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, i18next, Lucide Icons, bundled `@fontsource/inter` & `@fontsource/noto-sans-devanagari`, PWA Service Worker.
- **Backend:** Python 3.11, FastAPI, Pydantic v2, SQLAlchemy 2.0, SQLite (`WAL` + foreign keys), Uvicorn, Pytest.
- **Infrastructure:** Docker, Docker Compose, Nginx, persistent Docker volume (`kaamkibaat_data`).

---

## Quick Start (Docker Compose — No `.env` or API Keys Required)

> **Note:** Initial `docker compose up --build` requires internet access to download base images and npm/pip packages unless already cached locally.

```bash
git clone https://github.com/DhirajK24/Kaam-Ki-Baat-App-.git
cd Kaam-Ki-Baat-App-
docker compose up --build
```

Open **`http://localhost:3000`** in your browser.

The backend automatically initializes the SQLite schema and idempotently seeds **40 realistic demo jobs**, **10 fictional employers**, **10 fictional workers**, and **sample applications** on first startup.

### Optional AI Configuration

Core functionality runs 100% locally via `LocalRuleBasedProvider`. To optionally enable Gemini-assisted extraction, copy `.env.example` to `.env`:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
```

If the key is absent, invalid, timed out, or unavailable, the backend automatically falls back to the local rule-based engine.

---

## Demo Walkthrough

1. **Onboarding:** Select **हिन्दी**, **मराठी**, or **English**, optionally listen to the audio preview, and pick **I Need Work** (Worker) or **I Need Workers** (Employer).
2. **Worker Search:** Tap the central green microphone (or tap a sample query / type *"मुझे पुणे में मजदूरी का काम चाहिए"*). Inspect ranked job cards, match scores, and tap **Listen** or **Apply Now**.
3. **Employer Posting:** Switch to Employer mode from **Profile** (or choose a seeded employer persona), open **Post Job by Voice**, speak or enter *"मुझे पुणे में तीन मजदूर चाहिए। रोज 800 रुपये दूंगा। सुबह 9 बजे से शाम 6 बजे तक काम है।"*, review the structured fields, and publish.
4. **End-to-End Status Sync:** Return to Worker mode, locate and apply for the newly published job, switch back to Employer → **Applicants** → **Accept**, and observe the worker's **My Applications** status update to **Accepted** while vacancies decrement.

---

## Local Development & Automated Testing

### Backend (`pytest`)
```bash
cd backend
python -m venv .venv
# Activate venv, then:
pip install -r requirements.txt
pytest -v
```

### Frontend Unit Tests & Build (`vitest` + `vite`)
```bash
cd frontend
npm install
npm test
npm run build
```

### End-to-End Tests (`playwright`)
Start the backend (`uvicorn app.main:app --port 8000`) and frontend (`npm run dev`), then run:
```bash
cd frontend
npm run test:e2e
```

---

## Accessibility & Mobile-First Design

- **Touch Targets:** Minimum `44×44px` (`48px+` on primary actions and bottom navigation).
- **High Contrast & Typography:** `#15803D` primary green, `#F59E0B` amber highlights, `#F7F8F2` warm background, bundled Devanagari + Inter fonts.
- **Voice + Manual Parity:** Every voice action includes an editable text box and standard form controls.
- **Reduced Motion & Semantics:** Respects `prefers-reduced-motion`, includes skip links, ARIA live status regions, and responsive `320px`–desktop layouts.

---

## Browser Voice Compatibility Notes

- Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) works best in Chrome/Edge on Android and desktop over `localhost` or `HTTPS` and relies on browser-managed speech recognition services (requiring internet access).
- Firefox and some iOS WebViews do not expose `SpeechRecognition`; KaamKiBaat automatically detects this and surfaces the editable text search fallback without showing fake success states.
- Text-to-Speech (`SpeechSynthesis`) depends on OS/browser-installed Hindi (`hi-IN`) and Marathi (`mr-IN`) voices; if missing, a non-blocking notice is shown while keeping job text visible.

---

## Security & Known Prototype Limitations

- **Demo Sessions Only:** Uses isolated signed `HttpOnly` cookie demo sessions (`kaamkibaat_session`) without OTP, Aadhaar, or password authentication. Not intended for production identity verification.
- **No Fabricated Verification:** Demo listings are explicitly labeled as demonstration data and include a Worker Safety Notice warning against advance fees.
- **Local Analytics:** Activity events are stored locally in SQLite without third-party tracking.
- **Single-Worker SQLite:** Backend container runs 1 Uvicorn worker to match SQLite file locking and runtime-generated session secrets when `SESSION_SECRET` is omitted.

---

## Submission Links

- **Repository URL:** https://github.com/DhirajK24/Kaam-Ki-Baat-App-.git
- **Demo Video (YouTube, < 3 min):** https://youtu.be/2q4Bp305ZGA?si=M-vbKGB7Dd5UVpFL
- **Live URL (if hosted):** `<live-deployment-url>` (local Docker verification on `http://localhost:3000`)

---

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Demo Video Script](docs/DEMO_SCRIPT.md)
- [8-Slide Pitch Deck Content](docs/PITCH_DECK_CONTENT.md)
- [Automated & Verification Test Report](docs/TEST_REPORT.md)
- [Hackathon Submission Checklist](docs/HACKATHON_CHECKLIST.md)
