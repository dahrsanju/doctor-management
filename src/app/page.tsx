"use client";

import { useCallback, useEffect, useState } from "react";
import { DEMO_PATIENTS } from "@/lib/patients";
import { PatientCard } from "@/components/PatientCard";
import { SafetyAlerts } from "@/components/SafetyAlerts";
import { ResponseComparison } from "@/components/ResponseComparison";
import { GuidelineSources } from "@/components/GuidelineSources";
import type { ComposePromptResult, SafetyCheckResult } from "@/lib/types";

export default function Home() {
  const [selectedId, setSelectedId] = useState(DEMO_PATIENTS[0].id);
  const [safety, setSafety] = useState<SafetyCheckResult | null>(null);
  const [meta, setMeta] = useState<ComposePromptResult | null>(null);
  const [genericResponse, setGenericResponse] = useState("");
  const [indiaResponse, setIndiaResponse] = useState("");
  const [mode, setMode] = useState<string>("");
  const [apiNote, setApiNote] = useState<string>("");
  const [loadingSafety, setLoadingSafety] = useState(false);
  const [loadingAi, setLoadingAi] = useState(false);

  const patient = DEMO_PATIENTS.find((p) => p.id === selectedId)!;

  const loadSafety = useCallback(async (patientId: string) => {
    setLoadingSafety(true);
    try {
      const res = await fetch("/api/safety-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId }),
      });
      const data = await res.json();
      setSafety(data);
    } finally {
      setLoadingSafety(false);
    }
  }, []);

  const loadMeta = useCallback(async (patientId: string) => {
    const res = await fetch("/api/compose-prompt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ patientId }),
    });
    const data = await res.json();
    setMeta(data);
  }, []);

  useEffect(() => {
    loadSafety(selectedId);
    loadMeta(selectedId);
    setGenericResponse("");
    setIndiaResponse("");
  }, [selectedId, loadSafety, loadMeta]);

  async function runComparison() {
    setLoadingAi(true);
    try {
      const res = await fetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: selectedId }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setGenericResponse(data.genericResponse);
      setIndiaResponse(data.indiaResponse);
      setMode(data.mode);
      setApiNote(data.note ?? "");
    } catch (e) {
      setIndiaResponse(
        `Error: ${e instanceof Error ? e.message : "Request failed"}`
      );
    } finally {
      setLoadingAi(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      <header className="bg-teal-800 text-white px-6 py-5 shadow-lg">
        <div className="max-w-7xl mx-auto">
          <p className="text-teal-200 text-sm font-medium">Doctor BRAHMO — Apollo Chennai</p>
          <h1 className="text-2xl md:text-3xl font-bold mt-1">
            India Option C: Diabetes + Cardiovascular
          </h1>
          <p className="text-teal-100 mt-1 text-sm md:text-base">
            Unified clinical AI — RSSDI + CSI · Indian brands · ₹ pricing · Safety engine
          </p>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6 grid lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3 space-y-3">
          <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide">
            Demo patients (6)
          </h2>
          {DEMO_PATIENTS.map((p) => (
            <PatientCard
              key={p.id}
              patient={p}
              selected={p.id === selectedId}
              onSelect={() => setSelectedId(p.id)}
            />
          ))}
        </aside>

        <section className="lg:col-span-9 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">{patient.name}</h2>
            <p className="text-slate-600 mt-1">{patient.clinical_question}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
              <span>Conditions: {patient.conditions.join(" · ")}</span>
            </div>
            <button
              type="button"
              onClick={runComparison}
              disabled={loadingAi}
              className="mt-4 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-medium rounded-lg transition-colors"
            >
              {loadingAi ? "Generating…" : "Compare Generic vs India Option C"}
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <SafetyAlerts
                alerts={safety?.alerts ?? []}
                computed={safety?.computed_values}
                loading={loadingSafety}
              />
            </div>
            <GuidelineSources
              sources={meta?.guideline_sources ?? []}
              drugs={meta?.drugs_context ?? []}
              contacts={meta?.hospital_contacts ?? []}
            />
          </div>

          {apiNote && (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {apiNote}
            </p>
          )}

          <ResponseComparison
            genericResponse={genericResponse}
            indiaResponse={indiaResponse}
            loading={loadingAi}
            mode={mode}
          />

          <p className="text-xs text-slate-500 text-center pb-4">
            Architecture: ONE drug table + ONE guidelines table for both conditions.
            Add respiratory = new rows only. See docs/architecture.md
          </p>
        </section>
      </div>
    </main>
  );
}
