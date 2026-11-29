// Pre-generates a checked summary for every country and writes public/data/summaries.json.
// Run once on your computer: set $env:GEMINI_API_KEY first, then: npx tsx pipeline/summaries.ts
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isGrounded } from "../src/lib/grounding.js";

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, "..", "public", "data", "summaries.json");
const DATA = JSON.parse(readFileSync(join(here, "..", "public", "data", "data.json"), "utf8"));
const KEY = process.env.GEMINI_API_KEY;
if (!KEY) throw new Error("Set GEMINI_API_KEY in this PowerShell window first.");

const WORDS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
const MODEL = "gemini-flash-latest";
const SYSTEM =
  "You write short planning summaries for a health capacity dashboard. " +
  "Use ONLY the numbers that appear in the facts you are given. " +
  "Do not write any other digits. Write counts and ordinal ranks in words instead of digits. " +
  "Write exactly three complete sentences: (1) the current strain and where it ranks, (2) recovery against the pre-pandemic baseline, " +
  "(3) one practical priority action that the dashboard supports. Do not claim causes. " +
  "End with the phrase: Synthetic data.";

function factsFor(country: string) {
  const prio = DATA.priority.find((p: any) => p.country === country);
  const rec = DATA.recovery.find((r: any) => r.country === country);
  const regions = DATA.scenarios.filter((s: any) => s.country === country);
  const flags = DATA.workforce.filter((w: any) => w.country === country);
  const avg = regions.length ? regions.reduce((a: number, r: any) => a + r.freed_10_per_1000_pop, 0) / regions.length : 0;
  return {
    country,
    priority_rank: prio?.rank ?? 0,
    priority_rank_word: WORDS[(prio?.rank ?? 1) - 1] ?? "",
    total_countries: DATA.priority.length,
    strain_2023_2024: prio?.strain ?? 0,
    baseline_wait_weeks: rec?.baseline_wait ?? 0,
    current_wait_weeks: rec?.current_wait ?? 0,
    wait_gap_weeks: rec?.gap ?? 0,
    recovery_status: rec?.status ?? "unknown",
    flagged_region_years: flags.filter((f: any) => f.flag).length,
    region_years: flags.length,
    beds_freed_per_1000_people_avg: Number(avg.toFixed(2)),
    period_strain: "2023 to 2024",
    period_baseline: "2018 Q1 to 2020 Q1",
    synthetic: true,
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function ask(facts: unknown): Promise<{ text: string; finishReason: string }> {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents: [{ role: "user", parts: [{ text: JSON.stringify(facts) }] }],
    generationConfig: { maxOutputTokens: 1024, temperature: 0.2 },
  });
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": KEY! },
      body,
    });
    if (r.status === 429 || r.status === 503) {
      console.log(`  busy (${r.status}), waiting 60 seconds...`);
      await sleep(60000);
      continue;
    }
    if (!r.ok) throw new Error(`Gemini returned ${r.status}`);
    const data: any = await r.json();
    const c = data?.candidates?.[0];
    const text = (c?.content?.parts ?? []).map((p: any) => p.text ?? "").join("").trim();
    return { text, finishReason: c?.finishReason ?? "UNKNOWN" };
  }
  throw new Error("Still busy after several tries");
}

async function main() {
  const countries: string[] = DATA.priority.map((p: any) => p.country).sort();
  const out: Record<string, any> = {};
  let ok = 0;
  for (const country of countries) {
    const facts = factsFor(country);
    process.stdout.write(`${country}... `);
    try {
      const { text, finishReason } = await ask(facts);
      const complete = finishReason === "STOP" && text.endsWith("Synthetic data.");
      const grounded = complete && isGrounded(text, facts);
      if (grounded) {
        out[country] = { text, facts, checked: true };
        ok++;
        console.log("saved");
      } else {
        console.log(`not saved (${!complete ? "incomplete" : "numbers not in data"})`);
      }
    } catch (e: any) {
      console.log(`failed: ${e.message}`);
    }
    await sleep(8000); // pause between countries to stay within the free quota
  }
  writeFileSync(OUT, JSON.stringify({ generated_at: new Date().toISOString(), summaries: out }, null, 2));
  console.log(`\nSaved ${ok} of ${countries.length} checked summaries to public/data/summaries.json`);
}

main();