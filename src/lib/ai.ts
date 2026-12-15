// Gemini por REST (sin dependencias). Solo explica números ya calculados.
const MODELOS = ["gemini-3.8-flash"];

export async function gemini(prompt: string): Promise<string | null> {
  const key = process.env.GEMINI_KEY;
  if (!key) return null;
  for (const m of MODELOS) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
          signal: AbortSignal.timeout(15000),
        },
      );
      if (!r.ok) continue;
      const j = await r.json();
      const t = j?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof t === "string" && t.trim()) return t.trim();
    } catch {
      /* siguiente modelo */
    }
  }
  return null;
}
