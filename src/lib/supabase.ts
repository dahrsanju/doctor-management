import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { Drug, DrugInteraction, FormularyEntry, IndianGuideline } from "./types";
import { SEED_DRUGS, SEED_GUIDELINES, SEED_INTERACTIONS, SEED_FORMULARY } from "./seed-data";

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes("your_url") || key.includes("PASTE_")) {
    return null;
  }
  if (!client) client = createClient(url, key);
  return client;
}

export function useLocalSeed(): boolean {
  return getSupabase() === null;
}

function isSchemaMissing(error: { code?: string; message?: string }): boolean {
  return (
    error.code === "PGRST205" ||
    (error.message?.includes("Could not find the table") ?? false)
  );
}

function filterDrugsByTags(drugs: Drug[], conditionTags?: string[]): Drug[] {
  if (!conditionTags?.length) return drugs;
  return drugs.filter((d) =>
    conditionTags.some((t) => d.condition_tags.includes(t as Drug["condition_tags"][number]))
  );
}

function filterGuidelinesByTags(
  rows: IndianGuideline[],
  conditionTags?: string[]
): IndianGuideline[] {
  if (!conditionTags?.length) return rows;
  return rows.filter((g) =>
    conditionTags.some((t) =>
      g.condition_tags.includes(t as IndianGuideline["condition_tags"][number])
    )
  );
}

export async function fetchDrugs(conditionTags?: string[]): Promise<Drug[]> {
  const sb = getSupabase();
  if (!sb) return filterDrugsByTags(SEED_DRUGS, conditionTags);

  const { data, error } = await sb.from("drugs").select("*");
  if (error) {
    if (isSchemaMissing(error)) {
      console.warn("[supabase] drugs table missing — using embedded seed");
      return filterDrugsByTags(SEED_DRUGS, conditionTags);
    }
    throw error;
  }

  let drugs = (data ?? []) as Drug[];
  if (drugs.length === 0) return filterDrugsByTags(SEED_DRUGS, conditionTags);
  return filterDrugsByTags(drugs, conditionTags);
}

export async function fetchGuidelines(
  conditionTags?: string[]
): Promise<IndianGuideline[]> {
  const sb = getSupabase();
  if (!sb) return filterGuidelinesByTags(SEED_GUIDELINES, conditionTags);

  const { data, error } = await sb.from("indian_guidelines").select("*");
  if (error) {
    if (isSchemaMissing(error)) {
      console.warn("[supabase] indian_guidelines missing — using embedded seed");
      return filterGuidelinesByTags(SEED_GUIDELINES, conditionTags);
    }
    throw error;
  }

  let rows = (data ?? []) as IndianGuideline[];
  if (rows.length === 0) return filterGuidelinesByTags(SEED_GUIDELINES, conditionTags);
  return filterGuidelinesByTags(rows, conditionTags);
}

export async function fetchInteractions(): Promise<DrugInteraction[]> {
  const sb = getSupabase();
  if (!sb) return SEED_INTERACTIONS;

  const { data, error } = await sb.from("drug_interactions").select("*");
  if (error) {
    if (isSchemaMissing(error)) {
      console.warn("[supabase] drug_interactions missing — using embedded seed");
      return SEED_INTERACTIONS;
    }
    throw error;
  }

  const rows = (data ?? []) as DrugInteraction[];
  return rows.length > 0 ? rows : SEED_INTERACTIONS;
}

export async function fetchFormulary(): Promise<FormularyEntry[]> {
  const sb = getSupabase();
  if (!sb) return SEED_FORMULARY;

  const { data, error } = await sb
    .from("hospital_formulary")
    .select("*, drug:drugs(*)");

  if (error) {
    if (isSchemaMissing(error)) {
      console.warn("[supabase] hospital_formulary missing — using embedded seed");
      return SEED_FORMULARY;
    }
    // Join syntax may fail on some setups — try without join
    const { data: plain, error: plainErr } = await sb
      .from("hospital_formulary")
      .select("*");
    if (plainErr) {
      if (isSchemaMissing(plainErr)) return SEED_FORMULARY;
      throw plainErr;
    }
    return (plain ?? []) as FormularyEntry[];
  }

  const rows = (data ?? []) as FormularyEntry[];
  return rows.length > 0 ? rows : SEED_FORMULARY;
}

export function findDrugByName(name: string, drugs: Drug[]): Drug | undefined {
  const norm = name.toLowerCase().replace(/\s+/g, "");
  return drugs.find(
    (d) =>
      norm.includes(d.generic_name_normalized) ||
      d.generic_name_normalized.includes(norm.split(/\d/)[0]) ||
      d.indian_brand_name.toLowerCase().includes(name.toLowerCase())
  );
}
