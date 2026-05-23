# Architecture — India Option C (Diabetes + Cardiovascular)

## Scalability principle

**ONE set of tables serves ALL conditions.** Drugs, interactions, guidelines, and formulary are tagged with `condition_tags` JSONB arrays (`diabetes`, `cardiovascular`, `both`).

Adding Respiratory (Asthma + COPD) tomorrow:

1. Research Indian Chest Society guidelines
2. Source inhaler brands + ₹ from 1mg.com
3. `INSERT` new rows into `drugs`, `indian_guidelines`, `drug_interactions`, `hospital_formulary`
4. **Zero code changes** — safety engine, prompt composer, and UI filter by tags

## Data flow

```
Patient profile (TS) 
    → Safety Engine (eGFR, DDI, HF, hypo, CHA₂DS₂-VASc)
    → Prompt Composer (RSSDI + CSI guidelines, drugs, formulary, contacts)
    → Claude API (or mock for demo without key)
    → Side-by-side comparison UI
```

## Safety engine (`src/lib/safety-engine.ts`)

| Check | Trigger |
|-------|---------|
| eGFR / CKD | CKD-EPI 2021 from creatinine if eGFR not provided |
| Metformin renal | eGFR < 45 |
| SU in CKD | eGFR < 45 |
| HF contraindications | Pioglitazone, saxagliptin in HF patients |
| Hyperkalemia | K+ ≥ 5.0 + ACEi/ARB + MRA |
| Hypoglycemia | SU + beta-blocker, SU + elderly |
| DDI | All pairs from `drug_interactions` where both drugs active |
| CHA₂DS₂-VASc | AF in conditions |

## Prompt composer (`src/lib/prompt-composer.ts`)

- Filters guidelines and drugs by patient `condition_tags`
- Overlap patient (P6) pulls **both** RSSDI and CSI nodes
- Injects safety alerts as mandatory response requirements
- Generic prompt intentionally uses ADA/ACC-AHA for contrast

## Offline mode

If Supabase env vars are unset, embedded `seed-data.ts` mirrors `supabase/seed.sql` for local demo.

## API routes

| Route | Purpose |
|-------|---------|
| `POST /api/safety-check` | Run safety engine |
| `POST /api/compose-prompt` | Build India vs generic prompts |
| `POST /api/claude` | Generate comparison responses |

Surprise patients: POST with `{ "patient": { ... } }` body — no code changes required.
