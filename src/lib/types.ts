export type ConditionTag = "diabetes" | "cardiovascular" | "both";
export type HypoglycemiaRisk = "low" | "moderate" | "high";
export type WeightEffect = "gain" | "neutral" | "loss";
export type InteractionSeverity = "minor" | "moderate" | "major" | "contraindicated";

export interface Drug {
  id: string;
  generic_name: string;
  generic_name_normalized: string;
  drug_class: string;
  drug_subclass: string | null;
  indian_brand_name: string;
  manufacturer: string;
  mrp_price: string;
  nlem_status: boolean;
  renal_dosing: Record<string, unknown> | null;
  hf_safe: boolean;
  weight_effect: WeightEffect;
  hypoglycemia_risk: HypoglycemiaRisk;
  condition_tags: ConditionTag[];
}

export interface DrugInteraction {
  id: string;
  drug_a_id: string;
  drug_b_id: string;
  severity: InteractionSeverity;
  mechanism: string;
  clinical_effect: string;
  management: string;
  drug_a?: Drug;
  drug_b?: Drug;
}

export interface IndianGuideline {
  id: string;
  source_id: "RSSDI" | "CSI" | "MoHFW_STG" | "IHRS";
  condition: string;
  section: string;
  recommendation: string;
  evidence_level: string;
  condition_tags: ConditionTag[];
}

export interface FormularyEntry {
  id: string;
  drug_id: string;
  in_stock: boolean;
  stock_level: string;
  pharmacy_notes: string | null;
  drug?: Drug;
}

export interface SafetyAlert {
  id: string;
  severity: "info" | "warning" | "critical";
  category:
    | "renal"
    | "ddi"
    | "heart_failure"
    | "hypoglycemia"
    | "hyperkalemia"
    | "allergy"
    | "anticoagulation"
    | "general";
  title: string;
  message: string;
  drugs_involved?: string[];
}

export interface PatientProfile {
  id: string;
  name: string;
  scenario: string;
  age: number;
  sex: "M" | "F";
  bmi: number;
  conditions: string[];
  medications: string[];
  allergies: string[];
  labs: Record<string, string | number>;
  vitals: Record<string, string | number>;
  insurance: string;
  income: string;
  ecg?: string;
  clinical_question: string;
  condition_tags: ConditionTag[];
}

export interface SafetyCheckResult {
  alerts: SafetyAlert[];
  egfr: number | null;
  ckd_stage: string | null;
  cha2ds2_vasc: number | null;
  computed_values: Record<string, string | number>;
}

export interface ComposePromptResult {
  india_prompt: string;
  generic_prompt: string;
  guideline_sources: string[];
  drugs_context: string[];
  hospital_contacts: string[];
}
