# KaamKiBaat — 3-Minute Demo Video Script

**Target Duration:** ~2 minutes 55 seconds (under 3:00 limit)

---

### 0:00–0:20 — The Problem
**Visual:** Quick montage / slide of conventional English job portals vs. daily-wage naka / labour chowk.
**Narration:**
> "Millions of daily-wage and informal workers in India—electricians, helpers, domestic workers, delivery riders—still find work by standing at labour nakas or relying on word of mouth. Digital job portals force them through English forms, resumes, and complicated filters. If you can speak, why should you have to type a resume to find work?"

---

### 0:20–0:35 — Introducing KaamKiBaat
**Visual:** Open `http://localhost:3000` on mobile viewport (390px) showing the KaamKiBaat Welcome screen, Language Selection (`हिन्दी`, `मराठी`, `English`), and Role Selection.
**Narration:**
> "Meet KaamKiBaat — Speak. Find Work. Earn. बोलो। काम पाओ। कमाओ। It is a voice-first, multilingual gig and daily-wage job discovery platform built for Hindi, Marathi, and English speakers—and it runs completely out of the box without any mandatory paid API keys."

---

### 0:35–1:20 — Worker Demonstration
**Visual:**
1. Select **हिन्दी** and tap **मुझे काम चाहिए (I Need Work)**.
2. On Worker Home, tap the large green microphone (or tap/speak *"मुझे पुणे में मजदूरी का काम चाहिए।"*).
3. Show extracted intent leading to ranked database jobs in Pune with match scores (`% Match`), wages in `₹`, and match reasons.
4. Tap **सुनें (Listen)** on a job card to hear Web Speech Synthesis read the job details aloud.
5. Open Job Details, review the Worker Safety Notice, tap **आवेदन करें (Apply Now)**, add a quick note, and submit.

**Narration:**
> "A worker simply picks Hindi or Marathi, taps the giant green microphone, and speaks naturally: *'मुझे पुणे में मजदूरी का काम चाहिए।'* KaamKiBaat extracts the trade, city, wage, and timing using our multilingual engine and ranks real database jobs with an explainable match score—not a random number. Workers can listen to job details read aloud and apply in two taps without typing a resume."

---

### 1:20–2:05 — Employer Demonstration
**Visual:**
1. Open Profile → Switch to Employer Mode (or select Employer mode).
2. Tap **बोलकर काम पोस्ट करें (Post Job by Voice)**.
3. Speak or test: *"मुझे पुणे में तीन मजदूर चाहिए। रोज 800 रुपये दूंगा। सुबह 9 बजे से शाम 6 बजे तक काम है।"*
4. Show the auto-populated review form: `Construction Worker`, `Pune`, `3 vacancies`, `₹800/day`, `09:00 AM – 06:00 PM`, highlighting any missing fields cleanly without inventing details.
5. Publish the job and show it on Employer Home with live database stats.

**Narration:**
> "Local contractors and shop owners often don't have time for long HR forms either. An employer speaks in Hindi or Marathi: *'मुझे पुणे में तीन मजदूर चाहिए, रोज 800 रुपये दूंगा, सुबह 9 से शाम 6।'* KaamKiBaat structures the title, city, vacancies, daily wage, and shift timings for review—and publishes it immediately."

---

### 2:05–2:35 — Complete End-to-End Workflow
**Visual:**
1. Switch back to Worker Mode → Find Jobs → search and locate the newly published job.
2. Apply for the new job.
3. Switch to Employer → Applicants → tap **स्वीकार करें (Accept)**.
4. Return to Worker → My Applications → show status updated to **स्वीकृत (Accepted)** and vacancy decremented.

**Narration:**
> "Within seconds, a worker finds that newly published job and applies. The employer reviews the applicant, clicks Accept—which updates vacancies transactionally—and the worker immediately sees their status turn to Accepted."

---

### 2:35–2:55 — Technology & Impact
**Visual:** Architecture summary / mobile PWA & offline shell indicator.
**Narration:**
> "Built with React, TypeScript, Tailwind PWA, FastAPI, and SQLite inside Docker Compose, KaamKiBaat keeps core voice search, multilingual intent extraction, and weighted job matching 100% functional even without external LLM keys. Our goal is simple: make finding honest local work as natural as having a conversation."
