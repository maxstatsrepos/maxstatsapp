import { COMPETICIONES } from "@/lib/competitions";
import { getLeagueLogo } from "@/lib/logos";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const entries = await Promise.all(
      COMPETICIONES.map(async (c) => {
        const logo = await getLeagueLogo(c.code);
        return [c.code, logo] as const;
      }),
    );
    return Response.json(
      { logos: Object.fromEntries(entries) },
      { headers: { "Cache-Control": "private, max-age=3600" } },
    );
  } catch (e) {
    console.error("GET /api/logos/competiciones failed", e);
    return Response.json({ logos: {} });
  }
}
