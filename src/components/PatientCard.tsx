"use client";

import type { PatientProfile } from "@/lib/types";

interface Props {
  patient: PatientProfile;
  selected: boolean;
  onSelect: () => void;
}

export function PatientCard({ patient, selected, onSelect }: Props) {
  const tagColors: Record<string, string> = {
    diabetes: "bg-emerald-100 text-emerald-800",
    cardiovascular: "bg-rose-100 text-rose-800",
    both: "bg-violet-100 text-violet-800",
  };

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left rounded-xl border p-4 transition-all ${
        selected
          ? "border-teal-600 bg-teal-50 shadow-md ring-2 ring-teal-500/30"
          : "border-slate-200 bg-white hover:border-teal-300 hover:shadow-sm"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-slate-900">{patient.name}</h3>
        <span className="text-xs text-slate-500 shrink-0">{patient.age}{patient.sex}</span>
      </div>
      <p className="mt-1 text-sm text-teal-700 font-medium">{patient.scenario}</p>
      <div className="mt-2 flex flex-wrap gap-1">
        {patient.condition_tags.map((t) => (
          <span
            key={t}
            className={`text-xs px-2 py-0.5 rounded-full ${tagColors[t] ?? "bg-slate-100"}`}
          >
            {t}
          </span>
        ))}
      </div>
    </button>
  );
}
