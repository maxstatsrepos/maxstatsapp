import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export const metadata = { title: "Términos y condiciones" };

const T = [
  ["Cómo trabajo", "Analizo con el modelo Dixon-Coles (forma, posición, H2H y splits local/visitante) para darte probabilidades lo más cercanas a la realidad."],
  ["No soy infalible", "Ningún sistema garantiza aciertos. No prometo ganancias ni resultados."],
  ["No participo en tus apuestas", "No soy casa de apuestas, no cobro comisiones ni intervengo en lo que apuestes."],
  ["Juega con conciencia", "Apuesta solo lo que puedas perder. Si el juego afecta tu vida, busca ayuda."],
  ["Cuotas aproximadas", "Las cuotas son estimaciones Full Match (90 min), no oficiales."],
  ["IA en el análisis", "Uso IA para explicar los datos en lenguaje natural. La IA no inventa números: solo interpreta los que calcula el modelo."],
  ["Donaciones opcionales", "La app es gratis. Donar es voluntario."],
  ["Tu responsabilidad", "Al aceptar confirmas que eres mayor de edad y asumes total responsabilidad."],
  ["Limitación", "No me hago responsable por pérdidas económicas ni decisiones basadas en mi análisis."],
];

export default function Terminos() {
  return (
    <div>
      <Link href="/perfil" className="mb-4 inline-flex items-center gap-1 text-sm text-mute">
        <ChevronLeft size={16} /> Perfil
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">Términos y condiciones</h1>
      <div className="mt-6 space-y-3">
        {T.map(([t, d], i) => (
          <section key={t} className="card flex gap-4 p-4">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-cyan-300/10 text-xs font-bold text-cyan-300">
              {i + 1}
            </span>
            <div>
              <h2 className="text-sm font-semibold">{t}</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-mute">{d}</p>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
