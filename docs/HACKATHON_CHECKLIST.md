# KaamKiBaat — Hackathon Submission Checklist

## Product & Engineering Readiness
- [x] Voice-first job search with Hindi (`hi-IN`), Marathi (`mr-IN`), and English (`en-IN`) support
- [x] Full text & category fallback when microphone/Web Speech API is unavailable
- [x] Web Speech Synthesis read-aloud (`Listen`) with explicit missing-voice handling
- [x] Deterministic Python multilingual intent extraction (EN/HI/MR/Hinglish + Devanagari numerals)
- [x] Explainable multi-factor weighted job matching engine (35/25/20/10/10 + Haversine)
- [x] Optional AI provider abstraction defaulting to local rule-based extraction (no mandatory API keys)
- [x] Complete Worker workflow: Onboarding → Voice/Text Search → Filters → Job Details → Apply → My Applications → Saved Jobs → Profile
- [x] Complete Employer workflow: Voice/Manual Job Posting → Manage Jobs (Pause/Reopen/Close/Edit) → Review/Accept/Reject Applicants → Transactional Vacancy Updates
- [x] Isolated HttpOnly signed demo sessions + server-side role & ownership enforcement
- [x] Idempotent demo seeding (~40 jobs, 10 employers, 10 workers, sample applications)
- [x] Original KaamKiBaat SVG brand identity, PWA manifest, and offline shell service worker
- [x] Mobile-first accessible UI (`>= 48px` touch targets, `prefers-reduced-motion`, semantic HTML)

## Documentation & Artifacts
- [x] `README.md` with Docker quickstart and honest limitations
- [x] `docs/ARCHITECTURE.md`
- [x] `docs/DEMO_SCRIPT.md` (under 3 minutes)
- [x] `docs/PITCH_DECK_CONTENT.md` (8 slides, selectable text)
- [x] `docs/TEST_REPORT.md`
- [x] Record 3-minute YouTube demo video (https://youtu.be/2q4Bp305ZGA?si=M-vbKGB7Dd5UVpFL)
- [ ] Export 8-slide PDF pitch deck from `docs/PITCH_DECK_CONTENT.md`
- [x] Replace `<repository-url>` and demo video placeholder links in `README.md`
