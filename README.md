# Brahmo India Clinical — Option C

India-specific clinical decision support for **Type 2 Diabetes** and **Cardiovascular Disease** (Apollo Hospitals Chennai). One unified Supabase schema serves both conditions; adding a third clinical area requires only new data rows.

**Assessment:** Doctor BRAHMO — Full-Stack Developer (70% of selection)  
**Stack:** Next.js 16 · TypeScript · Supabase · Anthropic Claude · Tailwind CSS

---

## Features

| Feature | Description |
|---------|-------------|
| Unified drug DB | 35 drugs (diabetes + cardiac), Indian brands, ₹ MRP, NLEM flags |
| Guidelines | 19 nodes — RSSDI, CSI, IHRS, MoHFW (not ADA/ACC-AHA) |
| Safety engine | eGFR (CKD-EPI), DDI, HF contraindications, hypo risk, hyperkalemia, CHA₂DS₂-VASc |
| Prompt composer | Injects India context + safety alerts into Claude |
| Demo UI | 6 patients, side-by-side Generic vs India Option C |
| Surprise-ready | Custom patients via API `{ "patient": {...} }` |

---

## Quick start (reviewers)

### Prerequisites

- Node.js 18+
- Supabase account (free)
- Optional: Anthropic API key for live Claude (mock works without credits)

### 1. Clone and install

```powershell
git clone <your-repo-url>
cd assesement
npm install
```

### 2. Environment

```powershell
copy .env.local.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
LLM_API_KEY=your_anthropic_key   # optional — mock if unset or no credits
```

**Do not commit `.env.local`.**

### 3. Database

In Supabase **SQL Editor**, run in order:

1. `supabase/schema.sql`
2. `supabase/seed.sql`

Verify: open `http://localhost:3000/api/supabase-health` → `"drug_count": 35`

### 4. Run

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Demo patients

| ID | Scenario | Key demo points |
|----|----------|-----------------|
| p1 | Second-line drug | RSSDI, sulfa allergy, ₹ cap, Teneligliptin |
| p2 | CKD + insulin | STOP SU, eGFR 32, referrals |
| p3 | Uninsured | NLEM, cheap options, NAFLD |
| p4 | Acute STEMI | CSI protocol, penicillin block, fibrinolytic ₹ |
| p5 | Post-MI + AF | CHA₂DS₂-VASc, triple therapy, DOAC ₹ |
| p6 | **Overlap** | RSSDI + CSI, HF drugs, K+ alert, SGLT2i |

---

## API routes

| Method | Route | Body |
|--------|-------|------|
| POST | `/api/safety-check` | `{ "patientId": "p6" }` or `{ "patient": {...} }` |
| POST | `/api/compose-prompt` | `{ "patientId": "p1" }` |
| POST | `/api/claude` | `{ "patientId": "p1" }` → generic + India responses |
| GET | `/api/supabase-health` | Connection + row counts |

---

## Project structure

```
src/
  app/              # UI + API routes
  components/       # PatientCard, SafetyAlerts, ResponseComparison
  lib/              # safety-engine, prompt-composer, calculators, seed-data
supabase/
  schema.sql        # ONE unified schema (both conditions)
  seed.sql          # Researched Indian clinical data
docs/
  architecture.md   # Scalability design
  data_sources.md   # REQUIRED — where every data point came from
  DEMO_SCRIPT.md    # 20–25 min live demo outline
```

---

## Documentation

- [Architecture & scalability](docs/architecture.md)
- [Data sources](docs/data_sources.md) — **required for submission**
- [Demo script](docs/DEMO_SCRIPT.md) — for live 25-min call

---

## Submission deliverables (checklist)

- [x] Working demo (`npm run dev`)
- [x] Git repository with source code
- [x] `README.md` (this file)
- [x] `docs/architecture.md`
- [x] `docs/data_sources.md`
- [x] `supabase/schema.sql` + `supabase/seed.sql`
- [x] `.env.local.example` (no secrets)
- [ ] **You:** Push to GitHub/GitLab and email repo link by **27 May 2026**
- [ ] **You:** Re-verify 5 drug prices on 1mg.com before demo
- [ ] **You:** Revoke any API key shared in chat; use new key in `.env.local` only

---

## Scalability (interview answer)

> To add Respiratory (Asthma + COPD): research Indian Chest Society guidelines, source inhaler brands + ₹ from 1mg.com, `INSERT` into existing `drugs`, `indian_guidelines`, `drug_interactions`, `hospital_formulary`. **Zero table or code changes** — approximately 3–4 hours of research and data loading.

---

## License

Assessment submission — Doctor BRAHMO Healthcare Vertical, India.
