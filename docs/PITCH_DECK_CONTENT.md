# KaamKiBaat — 8-Slide Pitch Deck Content

*(All content below is structured as clean, selectable text for hackathon PDF submission.)*

---

## Slide 1 — KaamKiBaat
**Tagline:** Speak. Find Work. Earn. | बोलो। काम पाओ। कमाओ।  
**Subtitle:** Voice-First Gig & Daily-Wage Job Discovery for India's Informal Workforce  
**Event:** Scaler × Wispr Flow Hackathon (Round 2)

---

## Slide 2 — The Problem
- **Unreliable Discovery:** Daily-wage and informal workers rely on physical labour nakas, middlemen, and fragmented word of mouth.
- **Literacy & Language Barriers:** Mainstream employment portals assume English fluency, typing proficiency, and multi-page form filling.
- **Friction for Local Employers:** Small shop owners, contractors, and households struggle to publish clear openings quickly and find nearby workers.
- **Exclusion by Design:** Requirement of resumes and complex onboarding screens locks out capable skilled tradespeople.

---

## Slide 3 — The Solution: KaamKiBaat
- **Voice-First Search:** Tap a single large microphone button and speak naturally in **Hindi (`hi-IN`)**, **Marathi (`mr-IN`)**, or **English (`en-IN`)**.
- **Read-Aloud Job Cards:** Built-in Text-to-Speech lets workers listen to wages, timings, and job duties without having to read long descriptions.
- **Voice-Based Employer Posting:** Employers speak requirements (role, city, vacancies, daily wage, timings) and review an auto-structured job card.
- **Explainable Smart Matching:** Ranks real jobs by category, proximity, wage, skills, and availability with transparent match explanations.
- **Zero-Barrier Onboarding:** Minimal typing, mobile-first `48px+` touch targets, and instant text fallback when browser voice is unavailable.

---

## Slide 4 — Target Users & Market Context
**Target Users:**
- **Workers:** Construction helpers, electricians, plumbers, carpenters, domestic helpers, delivery riders, warehouse loaders, drivers, guards, painters, shop assistants, and farm workers.
- **Employers:** Local contractors, retail shops, warehouses, households, restaurants, and small service businesses.

**Market Context (Verified Public Data vs. Initial Target):**
- **Macro Potential:** According to the Government of India's Periodic Labour Force Survey (PLFS 2022–23) and NITI Aayog's *India's Booming Gig and Platform Economy* (2022), a large majority of India's workforce operates in informal and unorganized employment, alongside a rapidly growing gig workforce projected by NITI Aayog to reach 23.5 million workers by 2029–30.
- **Realistic Initial Target (Beachhead):** Hyperlocal daily-wage and micro-SME hiring in tier-2/tier-3 Maharashtra corridors (starting with Shirpur, Dhule, Nashik, and Pune), focusing on construction, retail, electrical, and logistics trades.

---

## Slide 5 — Product Demonstration
*(Insert live prototype screenshots from `http://localhost:3000` here during PDF export.)*
1. **3-Step Onboarding:** Language selection (`हिन्दी`, `मराठी`, `English`) with audio preview and instant Worker/Employer role selection.
2. **Worker Voice Discovery:** *"मुझे पुणे में मजदूरी का काम चाहिए"* → extracted filters → ranked DB jobs with match percentage (`% Match`) and read-aloud Listen button.
3. **Employer Voice Posting:** *"मुझे पुणे में तीन मजदूर चाहिए। रोज 800 रुपये दूंगा। सुबह 9 बजे से शाम 6 बजे तक काम है।"* → structured form highlighting missing fields → live publication.
4. **Closed-Loop Hiring:** Worker applies → Employer accepts (transactional vacancy update) → Worker sees `Accepted` status in My Applications.

---

## Slide 6 — Technology & Resilience
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, TanStack Query, i18next, Progressive Web App (offline shell + cached public catalog), Web Speech API (STT + TTS).
- **Backend:** Python FastAPI, Pydantic, SQLAlchemy, SQLite (persistent Docker volume), Nginx reverse proxy on port 3000.
- **Local Multilingual Intent Engine:** Unicode NFKC + Devanagari numeral normalization, EN/HI/MR/mixed keyword & transliteration dictionaries, fuzzy matching — **zero mandatory API keys**.
- **Explainable Matching Engine:** Weighted scoring (Category 35%, Location 25%, Wage 20%, Skills 10%, Availability 10%) with Haversine distance when coordinates exist and weight renormalization when preferences are omitted.
- **Cost & API Resilience:** Optional Gemini provider falls back automatically to the local rule-based engine if keys are missing, rate-limited, or unavailable. Text input fallback guarantees core functionality even when browser speech services are offline or unsupported.

---

## Slide 7 — Launch & Growth Plan (Future Pilot Targets)
*Note: The figures below are future pilot targets, not existing traction.*
- **Phase 1 Pilot Location:** Launch in **Shirpur** (followed by Dhule and Nashik) where construction, retail, and agro-storage hiring is dense and hyperlocal.
- **Community Distribution:**
  - Assisted onboarding at morning labour nakas and hardware/electrical supply markets.
  - Bilingual QR-code posters at local kirana shops, bus stands, and contractor offices.
  - Worker-to-worker and contractor referral loops.
- **Initial Pilot Targets (90 Days):**
  - **100** active workers onboarded
  - **20** local employers and contractors
  - **50** genuine verified local job postings

---

## Slide 8 — Impact Metrics, Roadmap & Risk Mitigation
**Proposed Impact Measurements:**
- Time from app open to first relevant job match
- Voice search completion rate vs. manual fallback rate
- Application completion rate & employer response rate
- Successful worker–employer connections & repeat employer postings

**Future Roadmap:**
- WhatsApp job alerts and status notifications
- IVR / missed-call voice access for feature-phone users
- Additional regional languages (Gujarati, Tamil, Telugu, Bengali, Kannada)
- Opt-in employer verification, worker work-history reputation, and OTP production auth
- On-device / offline speech recognition models

**Key Risks & Mitigations:**
| Risk | Mitigation |
|---|---|
| Fake or misleading job listings | Explicit worker safety notice (no advance fees), rate limiting, and future employer verification |
| Browser speech recognition errors in noisy environments | Editable live transcript, instant retry, and full manual text/category fallback |
| Low digital literacy | `48px+` touch targets, minimal form fields, read-aloud TTS, and assisted pilot onboarding |
| Unreliable mobile connectivity | Lightweight bundled fonts/assets, paginated APIs, and PWA offline shell |
