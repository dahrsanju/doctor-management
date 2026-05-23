"use client";

import { useState } from "react";
import Link from "next/link";

export default function SetupPage() {
  const [status, setStatus] = useState<string>("");
  const [tables, setTables] = useState<{ table_name: string; rows: number }[]>(
    []
  );
  const [loading, setLoading] = useState(false);

  async function runSetup() {
    setLoading(true);
    setStatus("");
    setTables([]);
    try {
      const res = await fetch("/api/setup-supabase", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setStatus("Database created successfully! Refresh Supabase Tables view.");
        setTables(data.tables ?? []);
      } else {
        setStatus(data.message ?? data.error ?? "Setup failed");
      }
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-lg mx-auto bg-white rounded-xl border shadow-sm p-6">
        <h1 className="text-xl font-bold text-slate-900">
          Create Supabase Tables (one click)
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          This runs <code className="bg-slate-100 px-1">full-setup.sql</code> on
          your project — no copy-paste in SQL Editor.
        </p>

        <ol className="mt-4 text-sm text-slate-700 space-y-2 list-decimal list-inside">
          <li>
            Open{" "}
            <a
              className="text-teal-700 underline"
              href="https://supabase.com/dashboard/project/pmyqelsoxuhipnyzskdl/settings/database"
              target="_blank"
              rel="noreferrer"
            >
              Database settings
            </a>
          </li>
          <li>Copy your <strong>Database password</strong> (reset if needed)</li>
          <li>
            Add to <code className="bg-slate-100 px-1">.env.local</code>:
            <pre className="mt-1 p-2 bg-slate-900 text-slate-100 text-xs rounded overflow-x-auto">
              SUPABASE_DB_PASSWORD=your_password_here
            </pre>
          </li>
          <li>
            Restart: <code className="bg-slate-100 px-1">npm run dev</code>
          </li>
          <li>Click the button below</li>
        </ol>

        <button
          type="button"
          onClick={runSetup}
          disabled={loading}
          className="mt-6 w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-medium rounded-lg"
        >
          {loading ? "Creating tables…" : "Create all tables + load data"}
        </button>

        {status && (
          <p
            className={`mt-4 text-sm p-3 rounded ${
              tables.length
                ? "bg-green-50 text-green-800"
                : "bg-amber-50 text-amber-900"
            }`}
          >
            {status}
          </p>
        )}

        {tables.length > 0 && (
          <table className="mt-3 w-full text-sm border">
            <thead>
              <tr className="bg-slate-100">
                <th className="text-left p-2">Table</th>
                <th className="text-right p-2">Rows</th>
              </tr>
            </thead>
            <tbody>
              {tables.map((t) => (
                <tr key={t.table_name} className="border-t">
                  <td className="p-2">{t.table_name}</td>
                  <td className="p-2 text-right">{t.rows}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <Link
          href="/"
          className="mt-6 inline-block text-teal-700 text-sm hover:underline"
        >
          ← Back to app
        </Link>
      </div>
    </main>
  );
}
