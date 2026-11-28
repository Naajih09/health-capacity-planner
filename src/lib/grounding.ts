// Guard for AI-written text: every number in the summary must match a number in the facts it was given.
// Checks digits and number words ("eighty-five", "second", "percent"). Only years are always allowed.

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

const YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];

const UNITS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const ORDINALS: Record<string, number> = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
};

// Word-number words that count as numbers. Spelled-out words are checked against the facts too.
const WORD_RE = /\b(?:(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\b/gi;

function wordValue(w: string): number | null {
  const s = w.toLowerCase().replace(/ /g, "-");
  if (s in UNITS) return UNITS[s];
  if (s in ORDINALS) return ORDINALS[s];
  if (s in TENS) return TENS[s];
  const [t, u] = s.split("-");
  if (t in TENS && u in UNITS) return TENS[t] + UNITS[u];
  return null;
}

// Pulls every number out of the text, as digits or as words.
export function numbersInText(text: string): { value: number; written: string; decimals: number }[] {
  const found: { value: number; written: string; decimals: number }[] = [];
  for (const m of text.matchAll(/-?\d+(?:\.\d+)?/g)) {
    const dp = m[0].includes(".") ? m[0].split(".")[1].length : 0;
    found.push({ value: Number(m[0]), written: m[0], decimals: dp });
  }
  for (const m of text.matchAll(WORD_RE)) {
    const v = wordValue(m[0]);
    if (v !== null) found.push({ value: v, written: m[0], decimals: 0 });
  }
  return found;
}

// Returns numbers in the text that the facts do not support.
export function unsupportedNumbers(text: string, facts: unknown): string[] {
  const available = [...factNumbers(facts), ...YEARS];
  const bad: string[] = [];
  for (const n of numbersInText(text)) {
    const tolerance = 0.5 * 10 ** -n.decimals + 1e-9; // rounding to the same number of decimals
    const ok = available.some((f) => Math.abs(f - n.value) <= tolerance);
    if (!ok) bad.push(n.written);
  }
  return bad;
}

export function isGrounded(text: string, facts: unknown): boolean {
  return unsupportedNumbers(text, facts).length === 0;
}