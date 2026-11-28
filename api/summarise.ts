// Vercel serverless function. Sends only the supplied facts to Gemini and returns a short summary.
// Requires the GEMINI_API_KEY environment variable, set in the Vercel project settings.

const MODELS = ["gemini-flash-latest", "gemini-flash-lite-latest"];

// Pulls the text and the finish reason out of a Gemini generateContent response.
export function extractText(data: any): { text: string; finishReason: string } {
  const candidate = data?.candidates?.[0];
  const parts = candidate?.content?.parts ?? [];
  return {
    text: parts.map((p: any) => p.text ?? "").join("").trim(),
    finishReason: candidate?.finishReason ?? "UNKNOWN",
  };
}

async function callModel(model: string, key: string, payload: string): Promise<Response> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  return fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: payload,
  });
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
    "Use ONLY the numbers that appear in the facts you are given. " +
    "Do not write any other digits. Write counts and ordinal ranks in words instead of digits " +
    "(for example: 'ranks first', 'two of the three quarters', 'one practical action'). " +
    "Write exactly three complete sentences: (1) the current strain and where it ranks, (2) recovery against the pre-pandemic baseline, " +
    "(3) one practical priority action that the dashboard supports. Do not claim causes. " +
    "End with the phrase: Synthetic data.";

  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: JSON.stringify(facts) }] }],
    generationConfig: {
      maxOutputTokens: 1024,
      temperature: 0.2,
      thinkingConfig: { thinkingBudget: 0 },
    },
  });

  // Try each model in turn. Move on only when a model is busy (429 or 503).
  let upstream: Response | undefined;
  for (const model of MODELS) {
    upstream = await callModel(model, key, payload);
    if (upstream.status !== 429 && upstream.status !== 503) break;
  }

  if (!upstream || !upstream.ok) {
    const detail = upstream ? await upstream.text().catch(() => "") : "";
    res.status(502).json({ error: `Gemini returned ${upstream?.status ?? "no response"}`, detail: detail.slice(0, 300) });
    return;
  }

  const data = await upstream.json();
  const { text, finishReason } = extractText(data);

  // Never show a reply that Gemini itself marked as cut off.
  if (finishReason !== "STOP") {
    res.status(502).json({ error: `Summary was cut off (${finishReason}). Try again.` });
    return;
  }
  if (!text || !text.endsWith("Synthetic data.")) {
    res.status(502).json({ error: "Summary was incomplete. Try again." });
    return;
  }
  res.status(200).json({ text });
}