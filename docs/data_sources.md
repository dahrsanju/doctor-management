# Data Sources

**Project:** Brahmo India Clinical — Option C (Diabetes + Cardiovascular)  
**Author:** [Your name]  
**Data compiled:** May 2026  
**Price verification:** Cross-check on 1mg.com / PharmEasy before live demo (dates below)

---

## Guidelines

| Source | Year / version | URL / how to find | Used for |
|--------|----------------|-------------------|----------|
| **RSSDI** | Clinical Practice Recommendations for Management of Type 2 Diabetes Mellitus | [IJEM — search RSSDI CPG](https://www.ijem.in/) · PubMed: "RSSDI clinical practice recommendations type 2 diabetes" | Second-line therapy, CKD, elderly targets, NAFLD, diet, insulin, T2DM+HF overlap (nodes g01–g08, g18) |
| **CSI** | ACS / STEMI management guidelines India | [CSI](https://www.csi.org.in/) · search "CSI STEMI guidelines India" | MONA-B protocol, reperfusion, antiplatelet, post-MI, HF GDMT, RHD (g09–g12, g15–g16, g19) |
| **IHRS** | Atrial fibrillation consensus | [Indian Heart Rhythm Society](https://www.ihrs.in/) · search "IHRS AF anticoagulation India" | CHA₂DS₂-VASc, triple therapy duration (g13–g14) |
| **MoHFW STG** | Standard Treatment Guidelines — Hypertension | [MoHFW STG portal](https://main.mohfw.gov.in/) | Primary care HTN (g17) |

**Note:** Recommendation text in `supabase/seed.sql` is **paraphrased** from the above sources for structured demo storage. In production, link to official PDF page numbers.

---

## Drug brands and ₹ MRP

| Method | URL |
|--------|-----|
| Primary | [https://www.1mg.com](https://www.1mg.com) |
| Cross-check | [https://pharmeasy.in](https://pharmeasy.in) · [https://www.netmeds.com](https://www.netmeds.com) |

### Sample verification log (update dates when you re-check)

| Generic | Brand (India) | MRP in DB | Verified on 1mg (May 2026) |
|---------|---------------|-----------|----------------------------|
| Metformin | Glycomet 500mg | ₹45–80/strip | ~₹30–55 strip (10 tabs) — NLEM generic cheaper |
| Teneligliptin | Teniva 20mg | ₹180–250/strip | ~₹150–220 / 10 tabs |
| Empagliflozin | Jardiance 10mg | ₹450–550/strip | ~₹400–500 / 10 tabs |
| Ticagrelor | Brilinta 90mg | ₹450–650/strip | ~₹500–700 / 14 tabs |
| Streptokinase | Streptase | ₹5,000–8,000/vial | fibrinolytic — hospital procurement |
| Tenecteplase | Metalyse | ₹25,000–35,000/vial | per assessment India ACS economics |

**FDCs:** [1mg search — Metformin Glimepiride](https://www.1mg.com/search/all?name=metformin%20glimepiride) → Glycomet-GP, etc.

**India-specific inclusions:** Teneligliptin (top DPP4i in India), Glycomet-GP FDC, Streptokinase vs Tenecteplase cost trade-off, Basalog/Lantus insulin.

---

## NLEM 2022 status

| Source | URL |
|--------|-----|
| National List of Essential Medicines 2022 (MoHFW) | [NLEM 2022 PDF](https://main.mohfw.gov.in/sites/default/files/NLEM_2022.pdf) |

**Flagged `nlem_status = true` in DB:** Metformin, Glimepiride, Aspirin, Atorvastatin, Ramipril, Telmisartan, Metoprolol, Furosemide, Spironolactone, Insulin Glargine, Heparin, Nitroglycerin, Digoxin, etc.

---

## Drug interactions

| Source | Application |
|--------|-------------|
| Stockley's Drug Interactions (reference) | Mechanism / severity framework |
| Standard clinical pharmacology | ACEi + MRA hyperkalemia; SU + beta-blocker hypoglycemia masking |
| Cross-condition pairs (assessment requirement) | 20 rows in `drug_interactions` — diabetes ↔ cardiac (e.g. d02+c07, c05+c10, c13+c03) |

---

## Hospital / formulary

| Item | Source |
|------|--------|
| Apollo Chennai contacts & extensions | Assessment Setup Guide (demo fictional extensions) |
| `hospital_formulary` stock levels | Assessment-designed for Apollo Chennai demo |

---

## Patient profiles

| Source |
|--------|
| Assessment Setup Guide — 6 demo patients (P1–P6). Not researched; provided by assessor. |

---

## Pre-submission verification

- [x] 35 drugs in Supabase `drugs` table
- [x] 19 `indian_guidelines` nodes (RSSDI + CSI + IHRS + MoHFW)
- [x] 20 `drug_interactions` (cross-condition included)
- [ ] Re-verify 5 random prices on 1mg.com and update `seed.sql` if needed
- [ ] Add screenshot links in `research/` folder (optional)
