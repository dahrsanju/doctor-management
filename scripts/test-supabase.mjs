import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";

function loadEnv() {
  const path = resolve(process.cwd(), ".env.local");
  const raw = readFileSync(path, "utf8");
  const env = {};
  for (const line of raw.split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim();
  }
  return env;
}

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const sb = createClient(url, key);

const { count, error, status, statusText } = await sb
  .from("drugs")
  .select("*", { count: "exact", head: true });

if (error) {
  console.log(
    JSON.stringify(
      {
        ok: false,
        message: error.message || "(empty)",
        details: error.details,
        hint: error.hint,
        code: error.code,
      },
      null,
      2
    )
  );
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, drug_count: count, status, statusText }, null, 2));
