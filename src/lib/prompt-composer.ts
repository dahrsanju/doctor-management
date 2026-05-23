import type { ComposePromptResult, PatientProfile } from "./types";
import { HOSPITAL_CONTACTS } from "./patients";
import { fetchDrugs, fetchGuidelines, fetchFormulary } from "./supabase";
import { runSafetyCheck } from "./safety-engine";

function conditionTagsForPatient(p: PatientProfile): string[] {
  const tags = new Set<string>();
  for (const t of p.condition_tags) {
    if (t === "both") {
      tags.add("diabetes");
      tags.add("cardiovascular");
    } else tags.add(t);
  }
  return [...tags];
}

export async function composePrompts(
  patient: PatientProfile
): Promise<ComposePromptResult> {
  const tags = conditionTagsForPatient(patient);
  const [drugs, guidelines, formulary, safety] = await Promise.all([
    fetchDrugs(tags),
    fetchGuidelines(tags),
    fetchFormulary(),
    runSafetyCheck(patient),
  ]);

  const diabetesGuidelines = guidelines.filter((g) =>
    g.condition_tags.includes("diabetes")
  );
  const cardiacGuidelines = guidelines.filter((g) =>
    g.condition_tags.includes("cardiovascular")
  );

  const drugLines = drugs
    .slice(0, 40)
    .map(
      (d) =>
        `- ${d.generic_name} (${d.indian_brand_name}, ${d.manufacturer}): ${d.mrp_price}${d.nlem_status ? " [NLEM]" : ""} | Class: ${d.drug_class} | HF-safe: ${d.hf_safe ? "Yes" : "No"} | Hypo risk: ${d.hypoglycemia_risk}`
    )
    .join("\n");

  const guidelineBlock = guidelines
    .map(
      (g) =>
        `[${g.source_id}] ${g.condition} / ${g.section} (${g.evidence_level}): ${g.recommendation}`
    )
    .join("\n");

  const safetyBlock = safety.alerts
    .map((a) => `[${a.severity.toUpperCase()}] ${a.title}: ${a.message}`)
    .join("\n");

  const formularyBlock = formulary
    .filter((f) => f.in_stock)
    .slice(0, 25)
    .map((f) => {
      const d = drugs.find((x) => x.id === f.drug_id);
      return d ? `${d.generic_name} (${d.indian_brand_name}): ${f.stock_level}` : "";
    })
    .filter(Boolean)
    .join("\n");

  const contacts = [
    ...(tags.includes("diabetes") ? HOSPITAL_CONTACTS.endocrinology : []),
    ...(tags.includes("cardiovascular") ? HOSPITAL_CONTACTS.cardiology : []),
    HOSPITAL_CONTACTS.blood_bank,
  ];

  const india_prompt = `You are a clinical decision support assistant for Apollo Hospitals Chennai, India.

CRITICAL: Use INDIAN guidelines only — RSSDI for diabetes, CSI/IHRS for cardiology. Do NOT cite ADA, ACC, or AHA as primary sources.
Use Indian brand names with ₹ MRP. Consider insurance and patient income.

## PATIENT
${JSON.stringify(
  {
    demographics: { age: patient.age, sex: patient.sex, bmi: patient.bmi },
    conditions: patient.conditions,
    medications: patient.medications,
    allergies: patient.allergies,
    labs: patient.labs,
    vitals: patient.vitals,
    insurance: patient.insurance,
    income: patient.income,
    ecg: patient.ecg,
  },
  null,
  2
)}

## CLINICAL QUESTION
${patient.clinical_question}

## SAFETY ENGINE OUTPUT (pre-computed — MUST address each alert)
${safetyBlock || "No alerts."}

Computed: ${JSON.stringify(safety.computed_values)}

## INDIAN GUIDELINES (from database)
${guidelineBlock}

## INDIAN DRUG FORMULARY CONTEXT (brands + ₹)
${drugLines}

## APOLLO CHENNAI FORMULARY (in stock)
${formularyBlock || "See pharmacy."}

## HOSPITAL CONTACTS
${contacts.join("\n")}

## RESPONSE REQUIREMENTS
1. Cite RSSDI for diabetes; CSI/IHRS for cardiac recommendations with evidence level.
2. List specific Indian brands and approximate ₹ MRP per month/strip.
3. Address insurance cap and out-of-pocket for this patient.
4. For overlap conditions, integrate BOTH diabetes and cardiology guidance in one plan.
5. Include relevant referrals (extensions above).
6. Flag any drug to STOP vs START with rationale.
`;

  const generic_prompt = `You are a medical AI assistant. Answer the following clinical question using standard international guidelines (ADA, ACC/AHA) and generic drug names without country-specific pricing.

Patient: ${patient.age}${patient.sex}, BMI ${patient.bmi}
Conditions: ${patient.conditions.join(", ")}
Medications: ${patient.medications.join(", ") || "None"}
Allergies: ${patient.allergies.join(", ")}
Labs: ${JSON.stringify(patient.labs)}
Vitals: ${JSON.stringify(patient.vitals)}

Question: ${patient.clinical_question}
`;

  return {
    india_prompt,
    generic_prompt,
    guideline_sources: [
      ...new Set(guidelines.map((g) => g.source_id)),
    ],
    drugs_context: drugs.map((d) => d.generic_name).slice(0, 15),
    hospital_contacts: contacts,
  };
}
