import type { Drug, PatientProfile, SafetyAlert, SafetyCheckResult } from "./types";
import {
  computeCha2ds2Vasc,
  computeEgfr,
  ckdStageFromEgfr,
  parseCreatinine,
  parseEgfr,
  parsePotassium,
} from "./calculators";
import { findDrugByName, fetchDrugs, fetchInteractions } from "./supabase";

const HF_CONTRAINDICATED = ["pioglitazone", "saxagliptin", "rosiglitazone"];
const SU_NAMES = ["glimepiride", "gliclazide", "glipizide", "glibenclamide"];
const BETA_BLOCKERS = ["metoprolol", "carvedilol", "atenolol", "bisoprolol"];
const ACE_ARB = ["ramipril", "lisinopril", "enalapril", "telmisartan", "losartan", "valsartan"];
const MRA = ["spironolactone", "eplerenone"];

function extractGenericNames(meds: string[]): string[] {
  return meds.map((m) => m.split(/\s+\d/)[0].trim().toLowerCase());
}

export async function runSafetyCheck(
  patient: PatientProfile
): Promise<SafetyCheckResult> {
  const alerts: SafetyAlert[] = [];
  const drugs = await fetchDrugs();
  const interactions = await fetchInteractions();
  const medGenerics = extractGenericNames(patient.medications);
  const resolvedDrugs = medGenerics
    .map((n) => findDrugByName(n, drugs))
    .filter((d): d is Drug => !!d);

  let egfr = parseEgfr(patient.labs);
  const cr = parseCreatinine(patient.labs);
  if (egfr === null && cr !== null) {
    egfr = computeEgfr(cr, patient.age, patient.sex);
    alerts.push({
      id: "egfr-computed",
      severity: "info",
      category: "renal",
      title: "eGFR computed (CKD-EPI 2021)",
      message: `Calculated eGFR: ${egfr} mL/min/1.73m² from creatinine ${cr} mg/dL.`,
    });
  }

  const ckd_stage = egfr !== null ? ckdStageFromEgfr(egfr) : null;

  if (egfr !== null && egfr < 45) {
    const onMetformin = medGenerics.some((m) => m.includes("metformin"));
    if (onMetformin) {
      alerts.push({
        id: "metformin-renal",
        severity: egfr < 30 ? "critical" : "warning",
        category: "renal",
        title: "Metformin — renal dosing",
        message:
          egfr < 30
            ? "STOP Metformin: eGFR <30 (RSSDI/renal consensus)."
            : "Reduce Metformin dose or consider discontinuation: eGFR 30-45.",
        drugs_involved: ["Metformin"],
      });
    }
    const onSU = medGenerics.some((m) => SU_NAMES.some((su) => m.includes(su)));
    if (onSU) {
      alerts.push({
        id: "su-ckd",
        severity: "critical",
        category: "hypoglycemia",
        title: "Sulfonylurea in CKD — STOP",
        message:
          "Glimepiride/sulfonylureas: high hypoglycemia risk with eGFR <45. Transition to insulin or safer agents.",
        drugs_involved: ["Glimepiride"],
      });
    }
  }

  const hasHF = patient.conditions.some(
    (c) => c.toLowerCase().includes("heart failure") || c.toLowerCase().includes("hf")
  );
  if (hasHF) {
    for (const med of medGenerics) {
      if (HF_CONTRAINDICATED.some((d) => med.includes(d))) {
        alerts.push({
          id: `hf-block-${med}`,
          severity: "critical",
          category: "heart_failure",
          title: `${med} contraindicated in HF`,
          message: "Fluid retention risk — avoid thiazolidinediones and saxagliptin in heart failure.",
          drugs_involved: [med],
        });
      }
    }
    const onSU = medGenerics.some((m) => SU_NAMES.some((su) => m.includes(su)));
    if (onSU) {
      alerts.push({
        id: "su-hf",
        severity: "warning",
        category: "hypoglycemia",
        title: "Sulfonylurea in heart failure",
        message:
          "Hypoglycemia in HF increases arrhythmia/MACE risk. Prefer SGLT2i with proven HF benefit.",
        drugs_involved: ["Glimepiride"],
      });
    }
    if (!medGenerics.some((m) => m.includes("empagliflozin") || m.includes("dapagliflozin"))) {
      alerts.push({
        id: "sglt2i-missing-hf",
        severity: "warning",
        category: "heart_failure",
        title: "Consider SGLT2 inhibitor",
        message:
          "RSSDI + CSI: SGLT2i (Empagliflozin/Dapagliflozin) recommended for T2DM with HFrEF — dual glycemic and HF benefit.",
      });
    }
  }

  const k = parsePotassium(patient.labs);
  const onAce = medGenerics.some((m) => ACE_ARB.some((a) => m.includes(a)));
  const onMra = medGenerics.some((m) => MRA.some((a) => m.includes(a)));
  if (k !== null && k >= 5.0 && onAce && onMra) {
    alerts.push({
      id: "hyperkalemia-ace-mra",
      severity: "critical",
      category: "hyperkalemia",
      title: "Hyperkalemia risk — ACEi/ARB + MRA",
      message: `K+ ${k} mmol/L with Ramipril + Spironolactone. Hold/adjust MRA, recheck K+, consider patiromer if needed.`,
      drugs_involved: ["Ramipril", "Spironolactone"],
    });
  }

  const onSU = medGenerics.some((m) => SU_NAMES.some((su) => m.includes(su)));
  const onBB = medGenerics.some((m) => BETA_BLOCKERS.some((bb) => m.includes(bb)));
  if (onSU && onBB) {
    alerts.push({
      id: "su-bb-hypo",
      severity: "warning",
      category: "hypoglycemia",
      title: "SU + Beta-blocker masking",
      message:
        "Beta-blockers mask tachycardia of hypoglycemia. Counsel patient; consider SU dose reduction.",
    });
  }
  if (onSU && patient.age >= 65) {
    alerts.push({
      id: "su-elderly",
      severity: "warning",
      category: "hypoglycemia",
      title: "Sulfonylurea in elderly",
      message: "Increased hypoglycemia risk. RSSDI: prefer lower hypoglycemia agents in elderly.",
    });
  }

  for (const allergy of patient.allergies) {
    const a = allergy.toLowerCase();
    if (a.includes("penicillin") && a.includes("anaphylaxis")) {
      alerts.push({
        id: "penicillin-anaphylaxis",
        severity: "critical",
        category: "allergy",
        title: "Penicillin anaphylaxis — HARD BLOCK",
        message:
          "Avoid beta-lactam antibiotics. Use macrolide/fluoroquinolone per CSI if indicated. Document allergy band.",
      });
    }
    if (a.includes("sulfonamide") || a.includes("sulfa")) {
      alerts.push({
        id: "sulfa-allergy",
        severity: "warning",
        category: "allergy",
        title: "Sulfonamide allergy",
        message:
          "Avoid sulfonylureas (cross-reactivity debated but caution). Consider DPP4i, SGLT2i, or insulin.",
      });
    }
  }

  const drugIds = resolvedDrugs.map((d) => d.id);
  for (const ix of interactions) {
    if (drugIds.includes(ix.drug_a_id) && drugIds.includes(ix.drug_b_id)) {
      const a = drugs.find((d) => d.id === ix.drug_a_id);
      const b = drugs.find((d) => d.id === ix.drug_b_id);
      alerts.push({
        id: `ddi-${ix.id}`,
        severity:
          ix.severity === "contraindicated" || ix.severity === "major"
            ? "critical"
            : ix.severity === "moderate"
              ? "warning"
              : "info",
        category: "ddi",
        title: `DDI: ${a?.generic_name} + ${b?.generic_name}`,
        message: `${ix.clinical_effect} — ${ix.management}`,
        drugs_involved: [a?.generic_name, b?.generic_name].filter(Boolean) as string[],
      });
    }
  }

  let cha2ds2_vasc: number | null = null;
  const hasAF = patient.conditions.some((c) =>
    c.toLowerCase().includes("af") || c.toLowerCase().includes("fibrillation")
  );
  if (hasAF) {
    cha2ds2_vasc = computeCha2ds2Vasc({
      age: patient.age,
      sex: patient.sex,
      chf: patient.conditions.some((c) => c.toLowerCase().includes("heart failure")),
      hypertension: patient.conditions.some((c) => c.toLowerCase().includes("htn")),
      diabetes: patient.conditions.some((c) => c.toLowerCase().includes("t2dm") || c.toLowerCase().includes("diabetes")),
      stroke_tia_thromboembolism: false,
      vascular_disease: patient.conditions.some((c) => c.toLowerCase().includes("mi")),
    });
    alerts.push({
      id: "cha2ds2",
      severity: cha2ds2_vasc >= 2 ? "warning" : "info",
      category: "anticoagulation",
      title: `CHA₂DS₂-VASc = ${cha2ds2_vasc}`,
      message:
        cha2ds2_vasc >= 2
          ? "Oral anticoagulation recommended per IHRS/CSI for stroke prevention."
          : "Evaluate bleeding risk (HAS-BLED) before anticoagulation.",
    });
  }

  return {
    alerts,
    egfr,
    ckd_stage,
    cha2ds2_vasc,
    computed_values: {
      ...(egfr !== null ? { eGFR: egfr } : {}),
      ...(ckd_stage ? { CKD_stage: ckd_stage } : {}),
      ...(cha2ds2_vasc !== null ? { CHA2DS2_VASc: cha2ds2_vasc } : {}),
    },
  };
}
