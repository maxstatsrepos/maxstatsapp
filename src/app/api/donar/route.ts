import { getSessionId } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  // Opcional: proteger tras sesión. Si quieres que sea público, borra estas 2 líneas.
  const uid = await getSessionId();
  if (uid == null) {
    return Response.json({ error: "No autenticado" }, { status: 401 });
  }

  const sugerida = Number(process.env.DONACION_SUGERIDA ?? "100");
  return Response.json(
    {
      tarjeta: process.env.TARJETA || "",
      confirmacion: process.env.NUM_VERIFICACION || "",
      sugerida: Number.isFinite(sugerida) ? sugerida : 100,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
