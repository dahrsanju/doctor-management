# 20–25 Minute Live Demo Script

Use this order for the video call. Total: ~22 minutes.

---

## 1. Architecture (2 min)

- **One schema** for diabetes + cardiovascular: `drugs`, `drug_interactions`, `indian_guidelines`, `hospital_formulary`
- Show Supabase Table Editor — 4 tables, `condition_tags` JSONB
- **Scalability:** "Adding respiratory = INSERT rows only, zero code changes" → `docs/architecture.md`

---

## 2. Data sourcing (2 min)

- Open `docs/data_sources.md`
- Highlight: RSSDI (not ADA), CSI (not ACC/AHA), 1mg.com prices, NLEM 2022, Teneligliptin

---

## 3. Diabetes scenario — P1 (3 min)

- Select **Failing Metformin — 48M**
- Show **Safety:** sulfa allergy alert
- Click **Compare Generic vs India Option C**
- Point out: RSSDI, Teneligliptin ₹, insurance cap, dietitian ext 3350

---

## 4. STEMI scenario — P4 (3 min)

- **Acute STEMI — 52M**
- Safety: penicillin anaphylaxis HARD BLOCK
- India panel: CSI minute protocol, Streptokinase vs Tenecteplase ₹, Dr. Venkat ext 4455

---

## 5. Overlap — P6 (5 min) — MONEY DEMO

- **Diabetes + Heart Failure — 58F**
- Safety alerts: K+ 5.1 + ACEi/MRA, SU in HF, SGLT2i recommendation, no Pioglitazone
- Guideline sources: **RSSDI + CSI** both shown
- India response: STOP harmful agents, START SGLT2i

---

## 6. Scalability proof (3 min)

"If we add Respiratory tomorrow:"
1. Indian Chest Society guidelines → `indian_guidelines` rows
2. Inhaler brands from 1mg.com → `drugs` rows
3. Interactions → `drug_interactions` rows
4. **No new tables, no engine changes** — ~3–4 hours research + data load

---

## 7. Surprise test readiness (2 min)

- Show API: `POST /api/safety-check` with custom patient body
- Or: describe a new patient verbally — system uses DB, not hardcoded P1–P6 only

```bash
curl -X POST http://localhost:3000/api/safety-check \
  -H "Content-Type: application/json" \
  -d "{\"patientId\": \"p6\"}"
```

---

## 8. Q&A + innovations (2 min)

- FDCs (Glycomet-GP), NLEM flags, Jan Aushadhi mention in guidelines
- Mock vs live Claude (if no API credits, explain prompt composer still injects full India context)

---

## Backup if live API fails

- **mock** badge is acceptable — emphasize Supabase + safety engine + prompt composer are the differentiators
