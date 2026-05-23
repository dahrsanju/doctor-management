import { NextRequest, NextResponse } from "next/server";
import { DEMO_PATIENTS } from "@/lib/patients";
import { runSafetyCheck } from "@/lib/safety-engine";
import type { PatientProfile } from "@/lib/types";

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

    const result = await runSafetyCheck(patient);
    return NextResponse.json(result);
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Safety check failed" },
      { status: 500 }
    );
  }
}
