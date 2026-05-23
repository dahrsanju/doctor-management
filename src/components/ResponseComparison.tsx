"use client";

interface Props {
  genericResponse: string;
  indiaResponse: string;
  loading?: boolean;
  mode?: string;
}

export function ResponseComparison({
  genericResponse,
  indiaResponse,
  loading,
  mode,
}: Props) {
  if (loading) {
    return (
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-slate-50 h-96 animate-pulse" />
        <div className="rounded-xl border bg-teal-50 h-96 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 gap-4">
      <div className="rounded-xl border border-slate-300 bg-slate-50 p-4">
        <h3 className="font-semibold text-slate-700 mb-2">
          Generic Claude (ADA / ACC-AHA)
        </h3>
        <pre className="text-sm whitespace-pre-wrap font-sans text-slate-800 leading-relaxed">
          {genericResponse || "Run analysis to compare responses."}
        </pre>
      </div>
      <div className="rounded-xl border-2 border-teal-500 bg-teal-50/50 p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-teal-800">
            India Option C (RSSDI / CSI)
          </h3>
          {mode && (
            <span className="text-xs bg-teal-200 text-teal-900 px-2 py-0.5 rounded">
              {mode}
            </span>
          )}
        </div>
        <pre className="text-sm whitespace-pre-wrap font-sans text-slate-800 leading-relaxed">
          {indiaResponse || "Run analysis to see India-specific guidance."}
        </pre>
      </div>
    </div>
  );
}
