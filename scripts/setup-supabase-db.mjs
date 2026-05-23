import pg from "pg";
import { readFileSync } from "fs";
import { resolve } from "path";

const PROJECT_REF = "pmyqelsoxuhipnyzskdl";

function loadEnv() {
  const env = {};
  try {
    const raw = readFileSync(resolve(process.cwd(), ".env.local"), "utf8");
    for (const line of raw.split("\n")) {
      const m = line.match(/^([A-Z_]+)=(.*)$/);
      if (m) env[m[1]] = m[2].trim();
    }
  } catch {
    /* optional */
  }
  return env;
}

const env = loadEnv();
const password =
  process.env.SUPABASE_DB_PASSWORD ||
  env.SUPABASE_DB_PASSWORD ||
  process.argv[2];

if (!password) {
  console.error(`
Missing database password.

Get it from Supabase Dashboard:
  Project Settings → Database → Database password
  (or reset password if you don't have it)

Then run:
  node scripts/setup-supabase-db.mjs YOUR_DATABASE_PASSWORD

Or add to .env.local:
  SUPABASE_DB_PASSWORD=your_password
`);
  process.exit(1);
}

const hosts = [
  `postgresql://postgres.${PROJECT_REF}:${encodeURIComponent(password)}@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`,
  `postgresql://postgres.${PROJECT_REF}:${encodeURIComponent(password)}@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`,
  `postgresql://postgres:${encodeURIComponent(password)}@db.${PROJECT_REF}.supabase.co:5432/postgres`,
];

const sql = readFileSync(resolve(process.cwd(), "supabase/full-setup.sql"), "utf8");

async function tryConnect(connectionString) {
  const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } });
  await client.connect();
  return client;
}

async function main() {
  let client;
  let lastErr;

  for (const cs of hosts) {
    try {
      console.log("Connecting...");
      client = await tryConnect(cs);
      console.log("Connected.");
      break;
    } catch (e) {
      lastErr = e;
      console.log("Retrying alternate host...");
    }
  }

  if (!client) {
    console.error("Connection failed:", lastErr?.message);
    process.exit(1);
  }

  try {
    console.log("Running full-setup.sql...");
    await client.query(sql);
    const counts = await client.query(`
      SELECT 'drugs' AS t, COUNT(*)::int AS n FROM drugs
      UNION ALL SELECT 'indian_guidelines', COUNT(*)::int FROM indian_guidelines
      UNION ALL SELECT 'drug_interactions', COUNT(*)::int FROM drug_interactions
      UNION ALL SELECT 'hospital_formulary', COUNT(*)::int FROM hospital_formulary
    `);
    console.log("\nSuccess! Row counts:");
    console.table(counts.rows);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
