import { getResumen, getUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getUser();
    if (!user) return Response.json({ user: null });
    const resumen = await getResumen(user.id);
    return Response.json({ user, resumen });
  } catch (e) {
    console.error("GET /api/me failed", e);
    return Response.json({ user: null, error: "Error interno" }, { status: 500 });
  }
}
