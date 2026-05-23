import { NextRequest, NextResponse } from "next/server";
import { DEMO_PATIENTS } from "@/lib/patients";
import { composePrompts } from "@/lib/prompt-composer";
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

    const result = await composePrompts(patient);
    return NextResponse.json(result);
  } catch (e) {
    console.error(e);
    const message =
      e instanceof Error
        ? e.message
        : typeof e === "object" && e !== null && "message" in e
          ? String((e as { message: unknown }).message)
          : "Compose failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
