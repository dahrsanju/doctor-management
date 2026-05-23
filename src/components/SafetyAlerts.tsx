"use client";

import type { SafetyAlert } from "@/lib/types";

interface Props {
  alerts: SafetyAlert[];
  computed?: Record<string, string | number>;
  loading?: boolean;
}

const severityStyles = {
  critical: "border-red-300 bg-red-50 text-red-900",
  warning: "border-amber-300 bg-amber-50 text-amber-900",
  info: "border-blue-200 bg-blue-50 text-blue-900",
};

export function SafetyAlerts({ alerts, computed, loading }: Props) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4 animate-pulse h-48" />
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-900 mb-3">Safety Engine</h2>

      {computed && Object.keys(computed).length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {Object.entries(computed).map(([k, v]) => (
            <span
              key={k}
              className="text-xs font-mono bg-slate-100 text-slate-700 px-2 py-1 rounded"
            >
              {k}: {v}
            </span>
          ))}
        </div>
      )}

      {alerts.length === 0 ? (
        <p className="text-sm text-slate-500">No alerts for this patient.</p>
      ) : (
        <ul className="space-y-2 max-h-80 overflow-y-auto">
          {alerts.map((a) => (
            <li
              key={a.id}
              className={`rounded-lg border px-3 py-2 text-sm ${severityStyles[a.severity]}`}
            >
              <div className="font-medium">{a.title}</div>
              <p className="mt-0.5 opacity-90">{a.message}</p>
              {a.drugs_involved?.length ? (
                <p className="mt-1 text-xs opacity-75">
                  Drugs: {a.drugs_involved.join(", ")}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
