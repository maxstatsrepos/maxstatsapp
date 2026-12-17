"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CircleCheck, CircleX, Clock, Radio, RefreshCw, Ticket } from "lucide-react";
import Crest from "@/components/Crest";
import { ErrorBox, Ring } from "@/components/ui";
import { useAuth } from "@/components/Providers";
import { emblemaUrl, getCompeticion } from "@/lib/competitions";
import { fechaLocal } from "@/lib/time";

interface Item {
  id: number;
  matchId: number | null;
  local: string;
  visitante: string;
  fecha: string;
  liga: string | null;
  ligaNombre: string;
  mercadoCorto: string;
  seleccionLabel: string;
  cuota: number;
  prob: number | null;
  estado: "pendiente" | "acierto" | "fallo";
  resultado: string | null;
  live: {
    status: string;
    fh: number | null;
    fa: number | null;
    utcDate: string;
  } | null;
}

function Estado({ it }: { it: Item }) {
  if (it.estado === "acierto")
    return (
      <span className="flex items-center gap-1.5 text-xs font-bold text-coral">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-coral/10">
          <CircleCheck size={14} aria-hidden />
        </span>
        Acertaste {it.resultado && `· ${it.resultado}`}
      </span>
    );
  if (it.estado === "fallo")
    return (
      <span className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-slate-400/10">
          <CircleX size={14} aria-hidden />
        </span>
        Fallaste {it.resultado && `· ${it.resultado}`}
      </span>
    );
  const l = it.live;
  const sc = l && l.fh != null ? `${l.fh}-${l.fa}` : "";
  if (l?.status === "IN_PLAY")
    return (
      <span className="flex items-center gap-2 text-xs font-bold text-coral">
        <span className="live-dot h-2 w-2 rounded-full bg-coral" />
        En vivo <span className="tnum">{sc}</span>
      </span>
    );
  if (l?.status === "PAUSED")
    return (
      <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-300">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-indigo-300/10">
          <Radio size={14} aria-hidden />
        </span>
        Descanso <span className="tnum">{sc}</span>
      </span>
    );
  const txt: Record<string, string> = {
    SUSPENDED: "Suspendido",
    POSTPONED: "Aplazado",
    CANCELLED: "Cancelado",
    FINISHED: "Verificando…",
  };
  if (l && txt[l.status])
    return (
      <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-amber-300/10">
          <Clock size={14} aria-hidden />
        </span>
        {txt[l.status]}
      </span>
    );
  return (
    <span className="flex items-center gap-1.5 text-xs font-semibold text-mute">
      <Clock size={14} aria-hidden />
      {l ? `Empieza ${fechaLocal(l.utcDate)}` : `Pendiente · ${it.fecha}`}
    </span>
  );
}

export default function Apuestas() {
  const { user, loading: authLoading, refresh } = useAuth();
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [filtro, setFiltro] = useState<
    "todas" | "pendiente" | "acierto" | "fallo"
  >("todas");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setBusy(true);
      try {
        const r = await fetch("/api/apuestas", { cache: "no-store" });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Error al cargar");
        setItems(j.items);
        setError(null);
        refresh();
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [refresh],
  );

  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(true);
    timer.current = setInterval(() => load(true), 60000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [user, load]);

  if (authLoading) return <div className="skeleton h-40" />;

  if (!user)
    return (
      <div className="card animate-pop mt-6 flex flex-col items-center gap-4 p-8 text-center">
        <Ticket size={34} strokeWidth={1.4} className="text-coral" aria-hidden />
        <div>
          <p className="text-lg font-bold">Tus apuestas, en un solo lugar</p>
          <p className="mt-1.5 text-sm text-mute">
            Entra con tu ID del bot y recupera todo tu historial.
          </p>
        </div>
        <Link href="/entrar?next=/apuestas" className="btn btn-primary w-full">
          Entrar
        </Link>
      </div>
    );

  if (user.hasPassword === false)
    return (
      <div className="card animate-pop mt-6 flex flex-col items-center gap-4 p-8 text-center">
        <Ticket size={34} strokeWidth={1.4} className="text-coral" aria-hidden />
        <div>
          <p className="text-lg font-bold">Crea tu contraseña</p>
          <p className="mt-1.5 text-sm text-mute">
            Para usar la app necesitas crear una contraseña. Es rápido y solo lo haces una vez.
          </p>
        </div>
        <Link href="/entrar?tab=bot" className="btn btn-primary w-full">
          Crear contraseña
        </Link>
      </div>
    );

  const all = items ?? [];
  const a = all.filter((i) => i.estado === "acierto").length;
  const f = all.filter((i) => i.estado === "fallo").length;
  const p = all.filter((i) => i.estado === "pendiente").length;
  const pct = a + f ? (a / (a + f)) * 100 : 0;
  const lista = filtro === "todas" ? all : all.filter((i) => i.estado === filtro);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Mis apuestas</h1>
        <button
          onClick={() => load()}
          aria-label="Actualizar"
          className="rounded-full border border-line bg-ink-800/70 p-2.5 text-coral"
        >
          <RefreshCw size={16} className={busy ? "animate-spin" : ""} aria-hidden />
        </button>
      </div>

      <section className="card animate-fade-up flex items-center gap-5 p-5">
        <Ring value={pct} size={84} colorByValue>
          <span className="text-lg font-bold tnum">
            {a + f ? `${pct.toFixed(0)}%` : "—"}
          </span>
        </Ring>
        <div className="grid flex-1 grid-cols-3 text-center">
          {[
            ["Aciertos", a, "text-coral"],
            ["Fallos", f, "text-slate-400"],
            ["Pendientes", p, "text-indigo-300"],
          ].map(([l, v, c]) => (
            <div key={l as string}>
              <p className={`text-2xl font-bold tnum ${c}`}>{v}</p>
              <p className="mt-0.5 text-[10px] uppercase tracking-wider text-mute">
                {l}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex gap-2 overflow-x-auto">
        {(
          [
            ["todas", "Todas"],
            ["pendiente", "Pendientes"],
            ["acierto", "Aciertos"],
            ["fallo", "Fallos"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setFiltro(k)}
            aria-pressed={filtro === k}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
              filtro === k
                ? "border-coral/40 bg-coral/10 text-coral"
                : "border-line text-mute"
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {error && <ErrorBox message={error} onRetry={() => load()} />}
      {!items &&
        !error &&
        [0, 1, 2].map((i) => (
          <div key={i} className="card space-y-3 p-4">
            <div className="flex items-center gap-3">
              <div className="skeleton skeleton-circle h-[34px] w-[34px]" />
              <div className="flex-1 space-y-2">
                <div className="skeleton skeleton-line w-2/3" />
                <div className="skeleton skeleton-line w-1/3" />
              </div>
            </div>
            <div className="skeleton h-12" />
            <div className="skeleton skeleton-line w-1/2" />
          </div>
        ))}
      {items && lista.length === 0 && (
        <div className="card p-8 text-center text-sm text-mute">
          {all.length === 0 ? (
            <>
              Aún no tienes apuestas.{" "}
              <Link href="/ligas" className="font-semibold text-coral">
                Analiza un partido
              </Link>
            </>
          ) : (
            "Sin resultados en este filtro."
          )}
        </div>
      )}

      <div className="space-y-3">
        {lista.map((it, i) => {
          const comp = getCompeticion(it.liga);
          return (
            <article
              key={it.id}
              className="card animate-fade-up p-4"
              style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
            >
              <div className="flex items-center gap-3">
                {comp ? (
                  <Crest src={emblemaUrl(comp.code)} name={comp.nombre} size={34} />
                ) : (
                  <Crest name={it.ligaNombre || "?"} size={34} />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {it.local} <span className="text-mute">vs</span> {it.visitante}
                  </p>
                  <p className="flex items-center gap-1.5 text-[11px] text-mute">
                    <span className="badge">#{it.id}</span>
                    <span className="truncate">{it.ligaNombre}</span>
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-2xl border border-line bg-ink-900/60 px-3.5 py-2.5">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-mute">
                    {it.mercadoCorto}
                  </p>
                  <p className="text-sm font-semibold">{it.seleccionLabel}</p>
                </div>
                <div className="text-right">
                  <p className="text-base font-bold text-coral tnum">
                    @{(it.cuota ?? 0).toFixed(2)}
                  </p>
                  {it.prob != null && (
                    <p className="text-[10px] text-mute tnum">
                      {it.prob.toFixed(0)}% modelo
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-3">
                <Estado it={it} />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
