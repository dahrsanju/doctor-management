import { NextResponse } from "next/server";
import { getSupabase, useLocalSeed } from "@/lib/supabase";

export async function GET() {
  if (useLocalSeed()) {
    return NextResponse.json({
      connected: false,
      mode: "embedded_seed",
      message:
        "Supabase not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local, then restart npm run dev.",
    });
  }

  const sb = getSupabase()!;
  const { count, error } = await sb
    .from("drugs")
    .select("*", { count: "exact", head: true });

  if (error) {
    const missingTable =
      error.code === "PGRST205" ||
      error.message?.includes("Could not find the table");
    return NextResponse.json({
      connected: !!sb,
      mode: missingTable ? "embedded_seed_fallback" : "supabase_error",
      message: error.message,
      hint: missingTable
        ? "App works with built-in data. Run supabase/schema.sql + seed.sql in SQL Editor to use Supabase."
        : "Check anon key and RLS policies.",
    });
  }

  return NextResponse.json({
    connected: true,
    mode: "supabase",
    drug_count: count ?? 0,
    message:
      count === 0
        ? "Connected but tables empty — run supabase/seed.sql"
        : "Supabase connected successfully",
  });
}
