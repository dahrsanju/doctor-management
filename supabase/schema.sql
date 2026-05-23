-- Brahmo India Clinical — ONE unified schema for diabetes + cardiovascular
-- Adding a 3rd condition = new rows only, zero schema changes

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE drugs (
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

CREATE INDEX idx_drugs_normalized ON drugs (generic_name_normalized);
CREATE INDEX idx_drugs_condition_tags ON drugs USING GIN (condition_tags);

CREATE TABLE drug_interactions (
  id TEXT PRIMARY KEY,
  drug_a_id TEXT NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
  drug_b_id TEXT NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
  severity TEXT NOT NULL CHECK (severity IN ('minor', 'moderate', 'major', 'contraindicated')),
  mechanism TEXT NOT NULL,
  clinical_effect TEXT NOT NULL,
  management TEXT NOT NULL,
  UNIQUE (drug_a_id, drug_b_id)
);

CREATE TABLE indian_guidelines (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL CHECK (source_id IN ('RSSDI', 'CSI', 'MoHFW_STG', 'IHRS')),
  condition TEXT NOT NULL,
  section TEXT NOT NULL,
  recommendation TEXT NOT NULL,
  evidence_level TEXT NOT NULL,
  condition_tags JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX idx_guidelines_source ON indian_guidelines (source_id);
CREATE INDEX idx_guidelines_condition_tags ON indian_guidelines USING GIN (condition_tags);

CREATE TABLE hospital_formulary (
  id TEXT PRIMARY KEY,
  drug_id TEXT NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
  in_stock BOOLEAN DEFAULT true,
  stock_level TEXT NOT NULL,
  pharmacy_notes TEXT
);

-- Row Level Security (enable for production)
ALTER TABLE drugs ENABLE ROW LEVEL SECURITY;
ALTER TABLE drug_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE indian_guidelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE hospital_formulary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read drugs" ON drugs FOR SELECT USING (true);
CREATE POLICY "Public read interactions" ON drug_interactions FOR SELECT USING (true);
CREATE POLICY "Public read guidelines" ON indian_guidelines FOR SELECT USING (true);
CREATE POLICY "Public read formulary" ON hospital_formulary FOR SELECT USING (true);
