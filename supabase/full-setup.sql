-- ONE-TIME SETUP: paste this entire file into Supabase SQL Editor and click RUN
-- Creates 4 tables + loads all clinical data (35 drugs, 19 guidelines, 20 interactions)

-- ========== SCHEMA ==========
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS drugs (
  id TEXT PRIMARY KEY,
  generic_name TEXT NOT NULL,
  generic_name_normalized TEXT NOT NULL,
  drug_class TEXT NOT NULL,
  drug_subclass TEXT,
  indian_brand_name TEXT NOT NULL,
  manufacturer TEXT NOT NULL,
  mrp_price TEXT NOT NULL,
  nlem_status BOOLEAN DEFAULT false,
  renal_dosing JSONB,
  hf_safe BOOLEAN DEFAULT true,
  weight_effect TEXT CHECK (weight_effect IN ('gain', 'neutral', 'loss')),
  hypoglycemia_risk TEXT CHECK (hypoglycemia_risk IN ('low', 'moderate', 'high')),
  condition_tags JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_drugs_normalized ON drugs (generic_name_normalized);
CREATE INDEX IF NOT EXISTS idx_drugs_condition_tags ON drugs USING GIN (condition_tags);

CREATE TABLE IF NOT EXISTS drug_interactions (
  id TEXT PRIMARY KEY,
  drug_a_id TEXT NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
  drug_b_id TEXT NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
  severity TEXT NOT NULL CHECK (severity IN ('minor', 'moderate', 'major', 'contraindicated')),
  mechanism TEXT NOT NULL,
  clinical_effect TEXT NOT NULL,
  management TEXT NOT NULL,
  UNIQUE (drug_a_id, drug_b_id)
);

CREATE TABLE IF NOT EXISTS indian_guidelines (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL CHECK (source_id IN ('RSSDI', 'CSI', 'MoHFW_STG', 'IHRS')),
  condition TEXT NOT NULL,
  section TEXT NOT NULL,
  recommendation TEXT NOT NULL,
  evidence_level TEXT NOT NULL,
  condition_tags JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_guidelines_source ON indian_guidelines (source_id);
CREATE INDEX IF NOT EXISTS idx_guidelines_condition_tags ON indian_guidelines USING GIN (condition_tags);

CREATE TABLE IF NOT EXISTS hospital_formulary (
  id TEXT PRIMARY KEY,
  drug_id TEXT NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
  in_stock BOOLEAN DEFAULT true,
  stock_level TEXT NOT NULL,
  pharmacy_notes TEXT
);

ALTER TABLE drugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE drug_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE indian_guidelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE hospital_formulary ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read drugs" ON drugs;
DROP POLICY IF EXISTS "Public read interactions" ON drug_interactions;
DROP POLICY IF EXISTS "Public read guidelines" ON indian_guidelines;
DROP POLICY IF EXISTS "Public read formulary" ON hospital_formulary;

CREATE POLICY "Public read drugs" ON drugs FOR SELECT USING (true);
CREATE POLICY "Public read interactions" ON drug_interactions FOR SELECT USING (true);
CREATE POLICY "Public read guidelines" ON indian_guidelines FOR SELECT USING (true);
CREATE POLICY "Public read formulary" ON hospital_formulary FOR SELECT USING (true);

-- ========== SEED DATA ==========
INSERT INTO drugs VALUES
('d01','Metformin','metformin','Biguanide',NULL,'Glycomet/Glyciphage','USV/Cipla','₹45-80/strip (10 tabs)',true,'{"egfr_lt_30":"contraindicated","egfr_30_45":"max 1000mg/day"}',true,'loss','low','["diabetes"]'),
('d02','Glimepiride','glimepiride','Sulfonylurea',NULL,'Amaryl/Glimisave','Sanofi/Emcure','₹120-180/strip',true,'{"egfr_lt_45":"avoid"}',false,'gain','high','["diabetes"]'),
('d03','Gliclazide','gliclazide','Sulfonylurea','Modified release','Diamicron MR','Servier','₹150-220/strip',false,'{"egfr_lt_30":"avoid"}',false,'gain','moderate','["diabetes"]'),
('d04','Teneligliptin','teneligliptin','DPP-4 inhibitor',NULL,'Teniva/Tendia','Glenmark/Micro Labs','₹180-250/strip (10)',false,'{"egfr_lt_15":"caution"}',true,'neutral','low','["diabetes"]'),
('d05','Sitagliptin','sitagliptin','DPP-4 inhibitor',NULL,'Januvia/Istavel','MSD/Sun Pharma','₹450-650/strip',false,'{"egfr_lt_30":"dose reduce"}',true,'neutral','low','["diabetes"]'),
('d06','Empagliflozin','empagliflozin','SGLT2 inhibitor',NULL,'Jardiance/Emglyn','Boehringer/Alkem','₹450-550/strip (~₹500/mo)',false,'{"egfr_lt_20":"avoid initiation"}',true,'loss','low','["diabetes","cardiovascular","both"]'),
('d07','Dapagliflozin','dapagliflozin','SGLT2 inhibitor',NULL,'Forxiga/Dapalex','AstraZeneca','₹400-500/strip',false,'{"egfr_lt_25":"avoid"}',true,'loss','low','["diabetes","cardiovascular","both"]'),
('d08','Pioglitazone','pioglitazone','Thiazolidinedione',NULL,'Pioz/Piosys','USV','₹80-120/strip',true,null,false,'gain','low','["diabetes"]'),
('d09','Insulin Glargine','insulinglargine','Insulin','Basal','Lantus/Basalog','Sanofi/Biocon','₹650-950/cartridge',true,'{"egfr_any":"dose adjust hypo risk"}',true,'gain','moderate','["diabetes"]'),
('d10','Insulin Aspart','insulinaspart','Insulin','Rapid','NovoRapid','Novo Nordisk','₹700-900/cartridge',false,null,true,'gain','moderate','["diabetes"]'),
('d11','Metformin+Glimepiride','metforminglimepiride','FDC','SU combo','Glycomet-GP','USV','₹95-140/strip',true,'{"egfr_lt_45":"avoid SU component"}',false,'gain','high','["diabetes"]'),
('d12','Vildagliptin','vildagliptin','DPP-4 inhibitor',NULL,'Galvus','Novartis','₹350-480/strip',false,'{"egfr_lt_30":"avoid"}',true,'neutral','low','["diabetes"]'),
('d13','Saxagliptin','saxagliptin','DPP-4 inhibitor',NULL,'Onglyza','AstraZeneca','₹400-550/strip',false,null,false,'neutral','low','["diabetes"]'),
('d14','Acarbose','acarbose','Alpha-glucosidase inhibitor',NULL,'Glucobay','Bayer','₹180-250/strip',false,null,true,'neutral','low','["diabetes"]'),
('d15','Linagliptin','linagliptin','DPP-4 inhibitor',NULL,'Trajenta','Boehringer','₹480-620/strip',false,'{"note":"no renal dose adjustment"}',true,'neutral','low','["diabetes"]'),
('c01','Aspirin','aspirin','Antiplatelet',NULL,'Ecosprin','USV','₹25-40/strip (75mg)',true,null,true,'neutral','low','["cardiovascular"]'),
('c02','Clopidogrel','clopidogrel','Antiplatelet','P2Y12','Clopilet/Plavix','Sun/Sanofi','₹120-280/strip',true,null,true,'neutral','low','["cardiovascular"]'),
('c03','Ticagrelor','ticagrelor','Antiplatelet','P2Y12','Brilinta','AstraZeneca','₹450-650/strip',false,null,true,'neutral','low','["cardiovascular"]'),
('c04','Atorvastatin','atorvastatin','Statin',NULL,'Atorva/Storvas','Zydus/Sun','₹80-200/strip',true,null,true,'neutral','low','["cardiovascular","diabetes"]'),
('c05','Ramipril','ramipril','ACE inhibitor',NULL,'Cardace/Hopace','Sanofi/Micro','₹90-180/strip',true,'{"egfr_lt_30":"start low, monitor K"}',true,'neutral','low','["cardiovascular","both"]'),
('c06','Telmisartan','telmisartan','ARB',NULL,'Telma/Telsartan','Glenmark','₹120-220/strip',true,null,true,'neutral','low','["cardiovascular","diabetes"]'),
('c07','Metoprolol','metoprolol','Beta-blocker',NULL,'Betaloc/Met XL','AstraZeneca','₹80-150/strip',true,null,true,'neutral','low','["cardiovascular"]'),
('c08','Carvedilol','carvedilol','Beta-blocker','Alpha-beta','Carvil/Carca','Cipla','₹100-180/strip',false,null,true,'neutral','low','["cardiovascular","both"]'),
('c09','Furosemide','furosemide','Loop diuretic',NULL,'Lasix/Frusemide','Sanofi','₹25-50/strip',true,null,true,'neutral','low','["cardiovascular"]'),
('c10','Spironolactone','spironolactone','MRA',NULL,'Aldactone','Pfizer','₹60-120/strip',true,'{"egfr_lt_30":"hyperkalemia risk"}',true,'neutral','low','["cardiovascular","both"]'),
('c11','Streptokinase','streptokinase','Fibrinolytic',NULL,'Streptase/Thromboflux','Various','₹5,000-8,000/vial',false,null,false,'neutral','low','["cardiovascular"]'),
('c12','Tenecteplase','tenecteplase','Fibrinolytic','TNK-tPA','Metalyse/Elaxim','Boehringer/Emcure','₹25,000-35,000/vial',false,null,false,'neutral','low','["cardiovascular"]'),
('c13','Apixaban','apixaban','DOAC','Factor Xa','Eliquis','Pfizer','₹900-1,200/strip (10)',false,'{"egfr_lt_15":"avoid"}',true,'neutral','low','["cardiovascular"]'),
('c14','Rivaroxaban','rivaroxaban','DOAC','Factor Xa','Xarelto','Bayer','₹850-1,100/strip',false,'{"egfr_lt_15":"avoid"}',true,'neutral','low','["cardiovascular"]'),
('c15','Dabigatran','dabigatran','DOAC','Thrombin','Pradaxa','Boehringer','₹800-1,000/strip',false,'{"egfr_lt_30":"avoid"}',true,'neutral','low','["cardiovascular"]'),
('c16','Heparin','heparin','Anticoagulant','UFH','Heprin/Heplock','Various','₹150-300/vial',true,null,true,'neutral','low','["cardiovascular"]'),
('c17','Enoxaparin','enoxaparin','Anticoagulant','LMWH','Clexane/Lonopin','Sanofi','₹350-550/pre-filled',false,'{"egfr_lt_30":"caution"}',true,'neutral','low','["cardiovascular"]'),
('c18','Nitroglycerin','nitroglycerin','Nitrate',NULL,'Sorbitrate','Abbott','₹40-80/strip',true,null,true,'neutral','low','["cardiovascular"]'),
('c19','Amiodarone','amiodarone','Antiarrhythmic',NULL,'Cordarone','Sanofi','₹80-150/strip',false,null,false,'neutral','low','["cardiovascular"]'),
('c20','Digoxin','digoxin','Cardiac glycoside',NULL,'Lanoxin','GSK','₹30-60/strip',true,'{"egfr_lt_50":"dose reduce"}',true,'neutral','low','["cardiovascular"]')
ON CONFLICT (id) DO NOTHING;

INSERT INTO indian_guidelines VALUES
('g01','RSSDI','T2DM','Second-line therapy','After metformin failure, add DPP-4i (Teneligliptin preferred in India), SGLT2i if ASCVD/HF/CKD, or basal insulin if HbA1c >9%. Avoid SU if hypoglycemia risk or sulfa allergy.','A','["diabetes"]'),
('g02','RSSDI','T2DM','CKD','eGFR <45: reduce/stop metformin; avoid sulfonylureas; SGLT2i if eGFR adequate; insulin preferred for glycemic control in advanced CKD.','A','["diabetes"]'),
('g03','RSSDI','T2DM','Affordability','Prioritize NLEM agents (metformin, glimepiride, insulin) for low-income patients. Jan Aushadhi stores offer subsidized generics.','Expert','["diabetes"]'),
('g04','RSSDI','T2DM','NAFLD','Pioglitazone may benefit NAFLD/NASH; weigh fluid retention risk. Lifestyle + metformin first-line.','B','["diabetes"]'),
('g05','RSSDI','T2DM','Elderly','Relaxed HbA1c target 7.5-8.0% in elderly with comorbidities, CKD, or hypoglycemia risk.','B','["diabetes"]'),
('g06','RSSDI','T2DM','Diet','South Indian diet: counsel on rice portion, sambar over coconut chutney, refer dietitian for regional meal planning.','Expert','["diabetes"]'),
('g07','RSSDI','T2DM+HF','Overlap','SGLT2 inhibitors recommended for patients with T2DM and HFrEF. Avoid pioglitazone and saxagliptin in HF.','A','["diabetes","both"]'),
('g08','RSSDI','T2DM','Insulin initiation','Start basal insulin (glargine) 10U HS, titrate 2U q3d; Indian brands Basalog/Lantus. Educate on pen technique.','A','["diabetes"]'),
('g09','CSI','STEMI','Minute 0-10','MONA-B: Morphine if pain, Oxygen if SpO2<90%, Nitrates if SBP>90, Aspirin 325mg chew, Beta-blocker if no contraindication, Anticoagulation. Activate cath lab if PCI-capable.','A','["cardiovascular"]'),
('g10','CSI','STEMI','Reperfusion','Primary PCI preferred if door-to-balloon <90min. If no PCI: fibrinolysis within 30min — Streptokinase (cost-effective) or Tenecteplase (faster, higher cost).','A','["cardiovascular"]'),
('g11','CSI','STEMI','Antiplatelet','Loading: Aspirin 325mg + Ticagrelor 180mg (or Clopidogrel 600mg if ticagrelor unavailable). Maintenance per DAPT protocol.','A','["cardiovascular"]'),
('g12','CSI','Post-MI','Secondary prevention','DAPT 12 months post-ACS unless high bleeding. High-intensity statin. ACEi/ARB. Beta-blocker.','A','["cardiovascular"]'),
('g13','IHRS','AF','Anticoagulation','CHA₂DS₂-VASc ≥2 (men) or ≥3 (women): oral anticoagulation. DOACs preferred over warfarin where affordable.','A','["cardiovascular"]'),
('g14','IHRS','AF+ACS','Triple therapy','Triple therapy (DAPT + OAC) limited to 1-4 weeks if high thrombotic risk, then dual therapy (OAC + clopidogrel) up to 12 months.','B','["cardiovascular"]'),
('g15','CSI','Heart Failure','GDMT','HFrEF: ACEi/ARB/ARNI + beta-blocker + MRA + SGLT2i. Monitor potassium with MRA + ACEi.','A','["cardiovascular","both"]'),
('g16','CSI','RHD','Valvular AF','Rheumatic heart disease common in India — anticoagulation for AF with mitral stenosis; consider valve assessment.','B','["cardiovascular"]'),
('g17','MoHFW_STG','HTN','Primary care','Start ACEi/ARB or CCB; thiazide-like diuretic as add-on. Telmisartan widely used in India.','A','["cardiovascular","diabetes"]'),
('g18','RSSDI','T2DM+HF','Glycemic targets','HbA1c target 7.0-8.0% in HF with CKD; avoid agents causing fluid retention or hypoglycemia.','B','["diabetes","both"]'),
('g19','CSI','Hyperkalemia','MRA safety','K+ >5.0: hold MRA, recheck; consider dietary K restriction; patiromer if persistent on necessary RAAS blockade.','B','["cardiovascular","both"]')
ON CONFLICT (id) DO NOTHING;

INSERT INTO drug_interactions VALUES
('i01','c05','c10','major','RAAS + MRA','Hyperkalemia','Monitor K+; hold MRA if K+ ≥5.5'),
('i02','d02','c07','moderate','Beta-blocker masks hypoglycemia','Delayed recognition of hypoglycemia','Counsel patient; consider SU alternative'),
('i03','d01','c05','minor','Both renally cleared','Additive renal monitoring','Monitor eGFR and K+'),
('i04','c01','c03','moderate','Dual antiplatelet','Bleeding risk with triple + OAC','Limit triple therapy duration per IHRS'),
('i05','c13','c03','major','Antiplatelet + anticoagulant','High bleeding','Shortest triple therapy duration; PPI if GI risk'),
('i06','d08','c10','moderate','Fluid retention','Worsening edema in HF','Avoid pioglitazone in HF'),
('i07','d06','c10','moderate','SGLT2i + MRA','Additive K+ effect possible','Monitor K+ when initiating SGLT2i'),
('i08','d02','d01','moderate','SU + metformin','Hypoglycemia','Common FDC; monitor in CKD/elderly'),
('i09','c04','d06','minor','No major interaction','Synergistic ASCVD benefit','Preferred combination post-MI with diabetes'),
('i10','c16','c11','major','Anticoagulation + lysis','Bleeding','Protocol-driven dosing in STEMI'),
('i11','d09','c07','moderate','Hypoglycemia masking','Masked hypoglycemia','Frequent glucose monitoring'),
('i12','c14','c03','major','DOAC + P2Y12','Bleeding with triple therapy','Use minimal triple therapy window'),
('i13','d04','c04','minor','DPP4i + statin','Generally safe','Standard monitoring'),
('i14','c06','d01','minor','ARB + metformin','Renoprotective combo','Monitor K+ and eGFR'),
('i15','d07','c08','minor','SGLT2i + carvedilol','Beneficial in HFrEF','Recommended overlap regimen'),
('i16','c19','c04','moderate','Amiodarone increases statin levels','Myopathy risk','Use lower statin dose'),
('i17','d02','c09','moderate','SU + diuretic','Hypoglycemia and dehydration','Monitor glucose and renal function'),
('i18','c05','d06','minor','ACEi + SGLT2i','Cardiorenal benefit','Monitor K+ and BP'),
('i19','c01','c13','major','Antiplatelet + DOAC','Bleeding','Triple therapy only when indicated, shortest duration'),
('i20','d13','c10','major','Saxagliptin HF risk + MRA K+','HF hospitalization; hyperkalemia','Avoid saxagliptin in HF; monitor K+')
ON CONFLICT (id) DO NOTHING;

INSERT INTO hospital_formulary VALUES
('f01','d01',true,'High','Jan Aushadhi generic available'),
('f02','d04',true,'High','Teneligliptin — top DPP4i at Apollo Chennai'),
('f03','d06',true,'Medium','Prior auth for some insurance'),
('f04','d09',true,'High','Cold chain maintained'),
('f05','c01',true,'High',null),
('f06','c03',true,'Medium','Brilinta in cath lab crash cart'),
('f07','c11',true,'Low','Non-PCI nights — verify batch'),
('f08','c12',true,'Medium','Cath lab preferred'),
('f09','c13',true,'Medium',null),
('f10','d08',true,'High',null),
('f11','c05',true,'High',null),
('f12','c10',true,'Medium','Monitor K+ with concurrent ACEi'),
('f13','d07',true,'Medium','HF clinic preferred stock'),
('f14','c04',true,'High',null),
('f15','d02',true,'High',null)
ON CONFLICT (id) DO NOTHING;

-- Verify
SELECT 'drugs' AS table_name, COUNT(*) AS rows FROM drugs
UNION ALL SELECT 'indian_guidelines', COUNT(*) FROM indian_guidelines
UNION ALL SELECT 'drug_interactions', COUNT(*) FROM drug_interactions
UNION ALL SELECT 'hospital_formulary', COUNT(*) FROM hospital_formulary;
