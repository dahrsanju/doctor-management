import { NextRequest, NextResponse } from "next/server";
import { DEMO_PATIENTS } from "@/lib/patients";
import { composePrompts } from "@/lib/prompt-composer";
import type { PatientProfile } from "@/lib/types";

async function callAnthropic(prompt: string): Promise<string> {
  const key = process.env.LLM_API_KEY || process.env.ANTHROPIC_API_KEY;
  if (!key || key.includes("your_key")) {
    return "";
  }

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Anthropic API: ${res.status} ${err}`);
  }

  const data = await res.json();
  const block = data.content?.find((c: { type: string }) => c.type === "text");
  return block?.text ?? "";
}

function mockIndiaResponse(patient: PatientProfile): string {
  const lines: string[] = [
    `## India Option C — ${patient.scenario}`,
    "",
    "**Guideline sources:** RSSDI 2023 (diabetes), CSI ACS 2024 (cardiology), IHRS AF consensus — NOT ADA/ACC-AHA.",
    "",
  ];

  if (patient.id === "p1") {
    lines.push(
      "**Second-line options (Indian brands + ₹):**",
      "- Teneligliptin (Teniva): ~₹200/month — low hypo risk, no sulfa cross-reactivity concern for DPP4i",
      "- Empagliflozin (Jardiance): ~₹500/month — if ASCVD risk; check insurance pre-auth",
      "- Avoid sulfonylureas (sulfa allergy)",
      "",
      "**RSSDI:** Add one agent to metformin; target HbA1c <7% if safe.",
      "**Referral:** Ms. Priya Raman, ext 3350 — South Indian diet counseling.",
      "**Insurance:** Stay within ₹5K cap — prioritize NLEM generics where possible."
    );
  } else if (patient.id === "p2") {
    lines.push(
      "**eGFR 32 (CKD 3b) — computed:** STOP Glimepiride (hypoglycemia risk). Reduce/stop Metformin.",
      "**Insulin:** Basalog (glargine) ~₹650-950/cartridge — start 10U HS per RSSDI.",
      "**Referrals:** Sister Lakshmi ext 3345, Dr. Ramachandran ext 4420, Dr. Iyer ext 4410.",
      "**Insurance:** Mostly exhausted — discuss Jan Aushadhi insulin options."
    );
  } else if (patient.id === "p3") {
    lines.push(
      "**Affordable regimen:** Metformin (₹50/mo) + Pioglitazone (₹80-120/strip) for NAFLD per RSSDI.",
      "**Teneligliptin** ~₹200/mo if needed vs Empagliflozin ~₹500/mo.",
      "**NLEM:** Metformin, Pioglitazone on essential list — cheapest options.",
      "**No insurance:** Jan Aushadhi / government dispensary first."
    );
  } else if (patient.id === "p4") {
    lines.push(
      "**CSI STEMI protocol:**",
      "- MINUTE 0: Aspirin 325mg chew (Ecosprin ₹25/strip), activate cath lab Dr. Venkat ext 4455",
      "- MINUTE 5: Ticagrelor 180mg load (Brilinta) if no bleed; Heparin per protocol",
      "- MINUTE 10: Primary PCI — Tenecteplase (₹25-35K) only if PCI unavailable; Streptokinase (₹5-8K) at non-PCI centers",
      "**ALLERGY:** Penicillin anaphylaxis — HARD BLOCK beta-lactams.",
      "**Contacts:** CCU ext 3322, O-neg blood bank standby."
    );
  } else if (patient.id === "p5") {
    lines.push(
      "**CHA₂DS₂-VASc = 4** → oral anticoagulation indicated (IHRS).",
      "**Triple therapy:** Aspirin + Ticagrelor + DOAC — limit to 1-4 weeks, then OAC + clopidogrel.",
      "**DOAC options:** Apixaban (Eliquis) ₹900-1,200/10 tabs; Rivaroxaban (Xarelto) ₹850-1,100.",
      "**CGHS:** Most agents covered."
    );
  } else if (patient.id === "p6") {
    lines.push(
      "**STOP/AVOID:** Pioglitazone (HF fluid retention), Glimepiride (hypo in HF).",
      "**START:** Empagliflozin or Dapagliflozin — RSSDI + CSI dual benefit for T2DM + HFrEF.",
      "**CRITICAL:** K+ 5.1 + Ramipril + Spironolactone — hold MRA, recheck K+ in 48-72h.",
      "**Guidelines merged:** RSSDI overlap node + CSI HF GDMT.",
      "**Referral:** Dr. Meena HF clinic ext 4465 (Tue/Thu)."
    );
  } else {
    lines.push(
      "Structured India-specific response using RSSDI/CSI guidelines, Indian brands, and ₹ pricing from database.",
      `Patient conditions: ${patient.conditions.join(", ")}`
    );
  }

  return lines.join("\n");
}

function mockGenericResponse(patient: PatientProfile): string {
  return [
    `## Generic AI Response — ${patient.scenario}`,
    "",
    "Per **ADA Standards of Care** and **ACC/AHA guidelines**:",
    "- Consider adding a GLP-1 RA, SGLT2 inhibitor, or sulfonylurea as second-line therapy.",
    "- Brand examples: Januvia, Jardiance, Glipizide (US formulations).",
    "- No ₹ pricing or Indian formulary data available.",
    "- Hospital referral: 'consult endocrinology' without local contacts.",
    "",
    "*(This illustrates why generic AI is inadequate for Apollo Chennai clinicians.)*",
  ].join("\n");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let patient: PatientProfile | undefined;

    if (body.patientId) {
      patient = DEMO_PATIENTS.find((p) => p.id === body.patientId);
    } else if (body.patient) {
      patient = body.patient as PatientProfile;
    }

    if (!patient) {
      return NextResponse.json({ error: "Patient not found" }, { status: 404 });
    }

    const { india_prompt, generic_prompt } = await composePrompts(patient);
    const key = process.env.LLM_API_KEY || process.env.ANTHROPIC_API_KEY;

    let indiaResponse: string;
    let genericResponse: string;
    let mode: "live" | "mock" = "mock";

    let note: string | undefined;

    if (key && !key.includes("your_key")) {
      try {
        const [india, generic] = await Promise.all([
          callAnthropic(india_prompt),
          callAnthropic(generic_prompt),
        ]);
        if (india && generic) {
          mode = "live";
          indiaResponse = india;
          genericResponse = generic;
        } else {
          indiaResponse = mockIndiaResponse(patient);
          genericResponse = mockGenericResponse(patient);
          note = "Claude returned empty — showing mock responses.";
        }
      } catch (apiErr) {
        indiaResponse = mockIndiaResponse(patient);
        genericResponse = mockGenericResponse(patient);
        const msg =
          apiErr instanceof Error ? apiErr.message : String(apiErr);
        note =
          msg.includes("credit balance") || msg.includes("billing")
            ? "Anthropic account has no credits — add billing at console.anthropic.com or use mock for demo."
            : `Claude API error — showing mock. ${msg.slice(0, 120)}`;
      }
    } else {
      indiaResponse = mockIndiaResponse(patient);
      genericResponse = mockGenericResponse(patient);
      note = "Set LLM_API_KEY in .env.local for live Claude responses.";
    }

    return NextResponse.json({
      indiaResponse,
      genericResponse,
      mode,
      note,
    });
  } catch (e) {
    console.error(e);
    const message =
      e instanceof Error
        ? e.message
        : typeof e === "object" && e !== null && "message" in e
          ? String((e as { message: unknown }).message)
          : "Claude route failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
