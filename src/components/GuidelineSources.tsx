"use client";

interface Props {
  sources: string[];
  drugs: string[];
  contacts: string[];
}

export function GuidelineSources({ sources, drugs, contacts }: Props) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-700">Active guideline sources</h3>
        <div className="mt-1 flex flex-wrap gap-1">
          {sources.length ? (
            sources.map((s) => (
              <span
                key={s}
                className="text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded"
              >
                {s}
              </span>
            ))
          ) : (
            <span className="text-xs text-slate-400">Select a patient</span>
          )}
        </div>
      </div>
      <div>
        <h3 className="text-sm font-semibold text-slate-700">Drugs in context</h3>
        <p className="text-xs text-slate-600 mt-1 line-clamp-3">
          {drugs.slice(0, 12).join(", ")}
          {drugs.length > 12 ? "…" : ""}
        </p>
      </div>
      <div>
        <h3 className="text-sm font-semibold text-slate-700">Apollo Chennai contacts</h3>
        <ul className="text-xs text-slate-600 mt-1 space-y-0.5 max-h-24 overflow-y-auto">
          {contacts.slice(0, 6).map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
