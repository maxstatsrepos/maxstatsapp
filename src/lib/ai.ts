import { cacheGet, cacheSet } from "./football";

const MODELOS = [
  "gemini-3.8-flash",
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-flash-latest",
];

const TTL_IA = 3 * 3600; // 3 h (se invalida igual cuando empieza el partido)

export async function gemini(prompt: string): Promise<string | null> {
  const key = process.env.GEMINI_KEY;
  if (!key) {
    console.warn("[gemini] GEMINI_KEY no definida");
    return null;
  }

  for (const m of MODELOS) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              maxOutputTokens: 180, // acorta la respuesta, ahorra tokens
              temperature: 0.4,
            },
          }),
          signal: AbortSignal.timeout(15000),
        },
      );

      if (!r.ok) {
        const txt = await r.text().catch(() => "");
        console.warn(`[gemini] ${m} → ${r.status} ${txt.slice(0, 200)}`);
        continue;
      }

      const j = await r.json();
      const t = j?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof t === "string" && t.trim()) {
        return t.trim();
      }

      console.warn(`[gemini] ${m} → respuesta vacía`, j);
    } catch (e) {
      console.warn(`[gemini] ${m} → error`, e);
    }
  }

  return null;
}

/**
 * Genera (o reutiliza) el análisis IA para un partido.
 * La clave de caché es por matchId, así todos los usuarios ven el mismo texto
 * y no se gastan tokens repetidos.
 */
export async function getAnalisisIA(
  matchId: number,
  prompt: string,
): Promise<string | null> {
  const key = `app:ia:${matchId}`;
  const cached = await cacheGet<string>(key, TTL_IA);
  if (cached) return cached;

  const ia = await gemini(prompt);
  if (ia) {
    await cacheSet(key, ia);
  }
  return ia;
}
