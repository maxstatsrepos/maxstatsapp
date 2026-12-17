"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BrainCircuit,
  ChevronRight,
  Download,
  LineChart,
  Sparkles,
  Target,
  Ticket,
  X,
} from "lucide-react";
import { COMPETICIONES, emblemaUrl } from "@/lib/competitions";
import Crest from "@/components/Crest";
import { Ring, SectionTitle } from "@/components/ui";
import { useAuth, useInstall } from "@/components/Providers";

const PASOS = [
  { icon: Target, t: "Elige un partido", d: "Ligas y copas con logos y horarios." },
  { icon: LineChart, t: "Modelo Dixon-Coles", d: "Forma, posición, H2H y xG calculados." },
  { icon: BrainCircuit, t: "Max lo explica", d: "IA que interpreta, sin inventar números." },
  { icon: Ticket, t: "Registra y sigue", d: "Verificación automática al terminar." },
];

const DISMISS_KEY = "ms_hide_install_until";

export default function Home() {
  const { user, resumen, loading } = useAuth();
  const { canInstall, install, installed, isIOS } = useInstall();
  const [hideInstall, setHideInstall] = useState(true);
  const [logos, setLogos] = useState<Record<string, string | null>>({});

  useEffect(() => {
    const until = Number(localStorage.getItem(DISMISS_KEY) || 0);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHideInstall(Date.now() < until);

    fetch("/api/logos/competiciones")
      .then((r) => r.json())
      .then((j) => setLogos(j.logos ?? {}))
      .catch(() => setLogos({}));
  }, []);

  const tot = resumen.aciertos + resumen.fallos;
  const pct = tot ? (resumen.aciertos / tot) * 100 : 0;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + 7 * 86400000));
    setHideInstall(true);
  };

  return (
    <div className="space-y-7">
      {canInstall && !installed && !hideInstall && (
        <div className="card animate-pop flex items-center gap-3 p-3.5">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-coral/10 text-coral">
            <Download size={19} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Instala MaxStats</p>
            <p className="text-xs text-mute">
              {isIOS
                ? "Pulsa Compartir y “Añadir a pantalla de inicio”."
                : "Acceso directo y modo pantalla completa."}
            </p>
          </div>
          {!isIOS && (
            <button onClick={install} className="btn btn-primary px-3.5 py-2 text-xs">
              Instalar
            </button>
          )}
          <button aria-label="Cerrar" onClick={dismiss} className="text-mute">
            <X size={16} aria-hidden />
          </button>
        </div>
      )}

      <section className="card animate-fade-up relative overflow-hidden p-6">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-coral/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-coral/5 blur-3xl"
        />
        <div className="relative flex items-center gap-5">
          <div className="min-w-0 flex-1">
            <p className="label flex items-center gap-1.5 text-coral">
              <Sparkles size={13} aria-hidden /> Tu analista de confianza
            </p>
            <h1 className="mt-2 text-[26px] font-bold leading-tight tracking-tight">
              {user ? (
                <>
                  Hola{user.username ? `, ${user.username}` : ""}.
                  <br />
                  <span className="text-mute">¿Qué analizamos?</span>
                </>
              ) : (
                <>
                  Fútbol con{" "}
                  <span className="text-coral-gradient">datos</span>
                  , no con corazonadas.
                </>
              )}
            </h1>
          </div>
          {user && !loading && (
            <Ring value={pct} size={92} colorByValue>
              <div className="text-center">
                <div className="text-xl font-bold leading-none tnum">
                  {tot ? `${pct.toFixed(0)}%` : "—"}
                </div>
                <div className="mt-1 text-[9px] uppercase tracking-widest text-mute">
                  acierto
                </div>
              </div>
            </Ring>
          )}
        </div>
        <div className="relative mt-6 flex gap-3">
          <Link href="/ligas" className="btn btn-primary flex-1">
            Analizar partido <ArrowRight size={17} aria-hidden />
          </Link>
          {user ? (
            <Link href="/apuestas" className="btn btn-ghost">
              <Ticket size={17} aria-hidden />
              {resumen.pendientes > 0 && (
                <span className="text-coral tnum">{resumen.pendientes}</span>
              )}
            </Link>
          ) : (
            <Link href="/entrar" className="btn btn-ghost">
              Entrar
            </Link>
          )}
        </div>
      </section>

      <section>
        <SectionTitle
          right={
            <Link
              href="/ligas"
              className="flex items-center text-xs font-semibold text-coral"
            >
              Ver todas <ChevronRight size={14} aria-hidden />
            </Link>
          }
        >
          Competiciones
        </SectionTitle>
        <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
          {COMPETICIONES.map((c, i) => (
            <Link
              key={c.id}
              href={`/ligas/${c.id}`}
              className="card card-hover animate-fade-up flex w-[104px] shrink-0 flex-col items-center gap-2.5 px-2 py-4"
              style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
            >
              <Crest
                src={logos[c.code] ?? emblemaUrl(c.code)}
                name={c.nombre}
                size={48}
              />
              <span className="line-clamp-2 text-center text-[11px] font-semibold leading-tight">
                {c.nombre}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle>Cómo funciona</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          {PASOS.map((p, i) => {
            const Icon = p.icon;
            return (
              <div
                key={p.t}
                className="card animate-fade-up p-4"
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <Icon size={22} strokeWidth={1.6} className="text-coral" aria-hidden />
                <p className="mt-3 text-sm font-semibold">{p.t}</p>
                <p className="mt-1 text-xs leading-snug text-mute">{p.d}</p>
              </div>
            );
          })}
        </div>
      </section>

      <p className="px-2 text-center text-[11px] leading-relaxed text-mute/70">
        MaxStats no es una casa de apuestas. Las cuotas son aproximadas (Full Match, 90 min).
        Juega con conciencia.
      </p>
    </div>
  );
}
