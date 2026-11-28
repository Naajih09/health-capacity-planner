// Vercel serverless function. Sends only the supplied facts to Gemini and returns a short summary.
// Requires the GEMINI_API_KEY environment variable, set in the Vercel project settings.

const MODEL = "gemini-flash-latest";

// Pulls the text out of a Gemini generateContent response.
export function extractText(data: any): string {
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  return parts.map((p: any) => p.text ?? "").join("").trim();
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "POST only" });
    return;
  }
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    res.status(500).json({ error: "GEMINI_API_KEY is not set on the server" });
    return;
  }
  const facts = req.body?.facts;
  if (!facts || typeof facts !== "object") {
    res.status(400).json({ error: "facts is required" });
    return;
  }

  const system =
    "You write short planning summaries for a health capacity dashboard. " +
    "Use ONLY the numbers that appear in the facts you are given. Do not introduce any other number. " +
    "Write exactly three sentences: (1) the current strain and where it ranks, (2) recovery against the pre-pandemic baseline, " +
    "(3) one practical priority action that the dashboard supports. Do not claim causes. " +
    "End with the phrase: Synthetic data.";

  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: JSON.stringify(facts) }] }],
    generationConfig: { maxOutputTokens: 300, temperature: 0.2 },
  });
  // Retry only when Google is busy (429 or 503), with a short wait between tries.
  let upstream: Response | null = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: payload,
    });
    if (upstream.status !== 429 && upstream.status !== 503) break;
    await new Promise((r) => setTimeout(r, 1500 * attempt));
  }

  if (!upstream.ok) {
    res.status(502).json({ error: `Gemini returned ${upstream.status}` });
    return;
  }
  const data = await upstream.json();
  const text = extractText(data);
  if (!text) {
    res.status(502).json({ error: "Gemini returned no text" });
    return;
  }
  res.status(200).json({ text });
}