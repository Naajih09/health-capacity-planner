// Guard for AI-written text: every number in the summary must match a number in the facts it was given.
// Years 2018 to 2026 and the digits 1 to 3 are allowed because summaries use them for periods and counts.

export function factNumbers(facts: unknown): number[] {
  const out: number[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "number" && Number.isFinite(v)) out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(facts);
  return out;
}

const ALLOWED = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 1, 2, 3];

// Returns numbers in the text that the facts do not support.
export function unsupportedNumbers(text: string, facts: unknown): string[] {
  const available = [...factNumbers(facts), ...ALLOWED];
  const tokens = text.match(/-?\d+(?:\.\d+)?/g) ?? [];
  const bad: string[] = [];
  for (const tok of tokens) {
    const v = Number(tok);
    const dp = tok.includes(".") ? tok.split(".")[1].length : 0;
    const tolerance = 0.5 * 10 ** -dp + 1e-9; // allows for rounding to the same number of decimals
    const ok = available.some((f) => Math.abs(f - v) <= tolerance);
    if (!ok) bad.push(tok);
  }
  return bad;
}

export function isGrounded(text: string, facts: unknown): boolean {
  return unsupportedNumbers(text, facts).length === 0;
}