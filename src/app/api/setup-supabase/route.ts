import { NextResponse } from "next/server";
import pg from "pg";
import { readFileSync } from "fs";
import { resolve } from "path";

const PROJECT_REF = "pmyqelsoxuhipnyzskdl";

function connectionStrings(password: string): string[] {
  const enc = encodeURIComponent(password);
  return [
    `postgresql://postgres.${PROJECT_REF}:${enc}@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`,
    `postgresql://postgres.${PROJECT_REF}:${enc}@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`,
    `postgresql://postgres:${enc}@db.${PROJECT_REF}.supabase.co:5432/postgres`,
  ];
}

export async function POST() {
  const password = process.env.SUPABASE_DB_PASSWORD;
  if (!password) {
    return NextResponse.json(
      {
        ok: false,
        error: "missing_password",
        message:
          "Add SUPABASE_DB_PASSWORD to .env.local (from Supabase → Settings → Database → Database password), then restart npm run dev.",
        helpUrl:
          "https://supabase.com/dashboard/project/pmyqelsoxuhipnyzskdl/settings/database",
      },
      { status: 400 }
    );
  }

  const sql = readFileSync(
    resolve(process.cwd(), "supabase/full-setup.sql"),
    "utf8"
  );

  let lastError: Error | null = null;

  for (const cs of connectionStrings(password)) {
    const client = new pg.Client({
      connectionString: cs,
      ssl: { rejectUnauthorized: false },
    });
    try {
      await client.connect();
      await client.query(sql);
      const counts = await client.query(`
        SELECT 'drugs' AS table_name, COUNT(*)::int AS rows FROM drugs
        UNION ALL SELECT 'indian_guidelines', COUNT(*)::int FROM indian_guidelines
        UNION ALL SELECT 'drug_interactions', COUNT(*)::int FROM drug_interactions
        UNION ALL SELECT 'hospital_formulary', COUNT(*)::int FROM hospital_formulary
      `);
      await client.end();
      return NextResponse.json({ ok: true, tables: counts.rows });
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      try {
        await client.end();
      } catch {
        /* ignore */
      }
    }
  }

  return NextResponse.json(
    {
      ok: false,
      error: "connection_failed",
      message: lastError?.message ?? "Could not connect to database",
    },
    { status: 500 }
  );
}
