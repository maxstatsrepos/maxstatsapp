"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  CircleDot,
  Crosshair,
  History,
  Sparkles,
  Swords,
  Ticket,
  TrendingUp,
  X,
} from "lucide-react";
import Crest from "@/components/Crest";
import { Bar, ErrorBox, Ring, Spinner } from "@/components/ui";
import { useAuth } from "@/components/Providers";
import { emblemaUrl, getCompeticion } from "@/lib/competitions";
import { MERCADOS, probACuota } from "@/lib/markets";
import { fechaLocal } from "@/lib/time";
import type { Analisis } from "@/lib/analysis";

const PASOS = [
  "Consultando el partido…",
  "Leyendo la forma de los equipos…",
  "Revisando enfrentamientos directos…",
  "Calculando Dixon-Coles…",
  "Max está redactando su análisis…",
];

export default function PartidoView({ id, liga }: { id: string; liga: string }) {
  const comp = getCompeticion(liga);
  const { user, refresh } = useAuth();
  const [a, setA] = useState<Analisis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paso, setPaso] = useState(0);
  const [sheet, setSheet] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    setA(null);
    setPaso(0);
    try {
      const r = await fetch(`/api/partido/${id}?liga=${liga}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "No pude analizar el partido");
      setA(j);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id, liga]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  useEffect(() => {
    if (a || error) return;
    const t = setInterval(
      () => setPaso((p) => Math.min(p + 1, PASOS.length - 1)),
      4500,
    );
    return () => clearInterval(t);
  }, [a, error]);

  const back = (
    <Link
      href={comp ? `/ligas/${comp.id}` : "/ligas"}
      className="mb-4 inline-flex items-center gap-1 text-sm text-mute"
    >
      <ChevronLeft size={16} aria-hidden /> {comp?.nombre ?? "Ligas"}
    </Link>
  );

  if (error)
    return (
      <div>
        {back}
        <ErrorBox message={error} onRetry={load} />
      </div>
    );

  if (!a)
    return (
      <div>
        {back}
        <div className="card animate-pop flex flex-col items-center gap-6 px-6 py-14 text-center">
          <Ring value={72} size={88} stroke={5}>
            <CircleDot
              size={26}
              className="animate-pulse text-cyan-300"
              strokeWidth={1.6}
            />
          </Ring>
          <div>
            <p className="text-base font-semibold">Analizando partido</p>
            <p key={paso} className="animate-fade-up mt-1.5 text-sm text-mute">
              {PASOS[paso]}
            </p>
          </div>
          <p className="max-w-[240px] text-[11px] leading-relaxed text-mute/70">
            La primera vez puede tardar unos segundos: la API gratuita limita las
            consultas.
          </p>
        </div>
      </div>
    );

  const { info, prob, homeStats: sl, awayStats: sv, h2h, ia } = a;
  const maxp = Math.max(prob["1"], prob.X, prob["2"]);
  const pred =
    maxp === prob["1"] ? info.home : maxp === prob["2"] ? info.away : "Empate";
  const conf =
    maxp > 50
      ? { t: "Alta", c: "text-cyan-300" }
      : maxp > 40
        ? { t: "Media", c: "text-indigo-300" }
        : { t: "Baja", c: "text-slate-400" };
  const fecha = fechaLocal(info.utcDate);
  const yaEmpezado = new Date(info.utcDate).getTime() <= Date.now();

  return (
    <div className="space-y-4 pb-24">
      {back}

      {/* Cabecera */}
      <section className="card animate-fade-up p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex w-[40%] flex-col items-center gap-2.5 text-center">
            <Crest src={info.homeCrest} name={info.home} size={64} />
            <p className="text-[13px] font-semibold leading-tight">{info.home}</p>
          </div>
          <div className="flex flex-col items-center pt-4">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-ink-800 text-mute ring-1 ring-line">
              <Swords size={16} strokeWidth={1.8} aria-hidden />
            </span>
          </div>
          <div className="flex w-[40%] flex-col items-center gap-2.5 text-center">
            <Crest src={info.awayCrest} name={info.away} size={64} />
            <p className="text-[13px] font-semibold leading-tight">{info.away}</p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-center gap-2 text-xs capitalize text-mute">
          {comp && (
            <Crest src={emblemaUrl(comp.code)} name={comp.nombre} size={20} />
          )}
          <span>
            {info.ligaNombre} · {fecha}
          </span>
        </div>
      </section>

      {/* Veredicto (dominante) */}
      <section
        className="animate-fade-up relative overflow-hidden rounded-3xl border border-cyan-300/25 bg-gradient-to-br from-cyan-400/10 via-ink-900/40 to-indigo-500/10 p-5 shadow-[0_20px_60px_-30px_rgba(34,211,238,0.5)]"
        style={{ animationDelay: "60ms" }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/10 blur-2xl"
        />
        <div className="relative flex items-center gap-5">
          <Ring value={maxp} size={104} stroke={9}>
            <span className="text-2xl font-bold tnum">{maxp.toFixed(0)}%</span>
          </Ring>
          <div className="min-w-0">
            <p className="label text-cyan-300">Predicción</p>
            <p className="mt-1 truncate text-xl font-bold">{pred}</p>
            <p className="mt-0.5 text-xs text-mute">
              Confianza{" "}
              <span className={`font-bold ${conf.c}`}>{conf.t}</span>
            </p>
          </div>
        </div>
      </section>

      {/* 1X2 */}
      <section className="card animate-fade-up p-5" style={{ animationDelay: "120ms" }}>
        <p className="label mb-4">Probabilidades 1X2</p>
        <div className="space-y-3.5">
          {[
            { l: "Local", v: prob["1"], c: "#22d3ee" },
            { l: "Empate", v: prob.X, c: "#818cf8" },
            { l: "Visitante", v: prob["2"], c: "#64748b" },
          ].map((r, i) => (
            <div key={r.l}>
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="text-slate-300">{r.l}</span>
                <span className="font-bold tnum" style={{ color: r.c }}>
                  {r.v.toFixed(1)}%
                </span>
              </div>
              <Bar value={r.v} color={r.c} delay={i * 120} marker={50} />
            </div>
          ))}
        </div>
      </section>

      {/* IA */}
      {ia && (
        <section
          className="animate-fade-up relative overflow-hidden rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-cyan-400/10 to-indigo-500/10 p-5"
          style={{ animationDelay: "180ms" }}
        >
          <p className="label flex items-center gap-1.5 text-cyan-300">
            <Sparkles size={13} aria-hidden /> Análisis de Max
          </p>
          <p className="mt-3 max-w-prose text-[14.5px] leading-relaxed text-slate-200">
            {ia}
          </p>
        </section>
      )}

      {/* xG */}
      <section className="card animate-fade-up p-5" style={{ animationDelay: "220ms" }}>
        <p className="label mb-4 flex items-center gap-1.5">
          <Crosshair size={13} aria-hidden /> Goles esperados (xG)
        </p>
        <div className="grid grid-cols-3 text-center">
          <div>
            <p className="text-2xl font-bold text-cyan-300 tnum">
              {prob.xg_local.toFixed(2)}
            </p>
            <p className="mt-1 text-[11px] text-mute">Local</p>
          </div>
          <div>
            <p className="text-2xl font-bold tnum">{prob.xg_total.toFixed(2)}</p>
            <p className="mt-1 text-[11px] text-mute">Total</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-indigo-300 tnum">
              {prob.xg_visitante.toFixed(2)}
            </p>
            <p className="mt-1 text-[11px] text-mute">Visitante</p>
          </div>
        </div>
      </section>

      {/* Mercados */}
      <section className="card animate-fade-up p-5" style={{ animationDelay: "260ms" }}>
        <p className="label mb-4 flex items-center gap-1.5">
          <TrendingUp size={13} aria-hidden /> Mercados clave
        </p>
        <div className="space-y-3.5">
          {[
            ["Over 1.5", prob.over_15],
            ["Over 2.5", prob.over_25],
            ["Over 3.5", prob.over_35],
            ["Ambos marcan", prob.ambos_marcan],
          ].map(([l, v], i) => (
            <div key={l as string}>
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="text-slate-300">{l}</span>
                <span className="font-bold text-cyan-300 tnum">
                  {(v as number).toFixed(1)}%
                </span>
              </div>
              <Bar value={v as number} color="#38bdf8" height={6} delay={i * 100} />
            </div>
          ))}
        </div>
      </section>

      {/* Forma y H2H */}
      <section
        className="card animate-fade-up space-y-4 p-5"
        style={{ animationDelay: "300ms" }}
      >
        <p className="label flex items-center gap-1.5">
          <History size={13} aria-hidden /> Contexto
        </p>
        {[
          { n: info.home, s: sl, c: info.homeCrest },
          { n: info.away, s: sv, c: info.awayCrest },
        ].map(({ n, s, c }) => (
          <div key={n} className="flex items-center gap-3">
            <Crest src={c} name={n} size={30} />
            <div className="min-w-0 flex-1">
              <div className="flex justify-between text-xs">
                <span className="truncate font-semibold">{n}</span>
                <span className="text-mute tnum">
                  Forma {(s.factor_forma * 100).toFixed(0)}%
                  {s.posicion ? ` · Pos ${s.posicion}` : ""}
                </span>
              </div>
              <div className="mt-1.5">
                <Bar value={s.factor_forma * 100} color="#22d3ee" height={5} />
              </div>
            </div>
          </div>
        ))}
        {h2h && (
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-ink-900/60 p-3.5">
            <Swords size={18} className="text-indigo-300" strokeWidth={1.7} aria-hidden />
            <p className="text-xs text-slate-300">
              H2H: <b className="text-cyan-300">{h2h.wins_a}V</b> ·{" "}
              <b>{h2h.draws}E</b> ·{" "}
              <b className="text-indigo-300">{h2h.wins_b}V</b>
              <span className="text-mute"> ({h2h.partidos} duelos)</span>
            </p>
          </div>
        )}
      </section>

      {/* CTA */}
      <div className="safe-b fixed inset-x-0 bottom-[84px] z-30 mx-auto w-full max-w-xl px-5">
        <button
          onClick={() => setSheet(true)}
          disabled={yaEmpezado}
          className="btn btn-primary w-full py-4 text-[15px]"
        >
          <Ticket size={18} aria-hidden />
          {yaEmpezado ? "El partido ya comenzó" : "Registrar apuesta"}
        </button>
      </div>

      {sheet && (
        <BetSheet
          a={a}
          liga={liga}
          logged={!!user}
          onClose={() => setSheet(false)}
          onDone={() => refresh()}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Sheet */
function BetSheet({
  a,
  liga,
  logged,
  onClose,
  onDone,
}: {
  a: Analisis;
  liga: string;
  logged: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [mkey, setMkey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<{ id: number; cuota: number } | null>(null);
  const [closing, setClosing] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Cerrar con animación
  const close = useCallback(() => {
    setClosing(true);
    setTimeout(onClose, 200);
  }, [onClose]);

  // Escape para cerrar + bloqueo de scroll del body
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [close]);

  // Focus trap simple
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const focusables = el.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const onTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onTab);
    first?.focus();
    return () => document.removeEventListener("keydown", onTab);
  }, []);

  async function guardar(skey: string) {
    if (!mkey) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/apuestas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matchId: a.info.matchId,
          liga,
          mercado: mkey,
          seleccion: skey,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "No se pudo guardar");
      setOk({ id: j.id, cuota: j.cuota });
      onDone();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const cfg = mkey ? MERCADOS[mkey] : null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm transition-opacity ${
        closing ? "opacity-0" : "opacity-100"
      }`}
      onClick={close}
      role="dialog"
      aria-modal="true"
      aria-label="Registrar apuesta"
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        className={`safe-b max-h-[85dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-[2rem] border border-b-0 border-line bg-ink-900 p-6 ${
          closing ? "sheet-closing" : "sheet"
        }`}
      >
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-line" />
        <div className="mb-5 flex items-start justify-between">
          <div>
            <p className="label">
              {ok
                ? "Listo"
                : cfg
                  ? "Elige tu selección"
                  : "¿En qué mercado apostaste?"}
            </p>
            <p className="mt-1 text-sm font-semibold">
              {a.info.home} vs {a.info.away}
            </p>
          </div>
          <button
            onClick={close}
            aria-label="Cerrar"
            className="rounded-full bg-ink-700 p-2 text-mute"
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        {!logged ? (
          <div className="py-6 text-center">
            <p className="text-sm text-mute">
              Inicia sesión para guardar tus apuestas y que las siga por ti.
            </p>
            <Link
              href={`/entrar?next=${encodeURIComponent(
                `/partido/${a.info.matchId}?liga=${liga}`,
              )}`}
              className="btn btn-primary mt-5 w-full"
            >
              Entrar
            </Link>
          </div>
        ) : ok ? (
          <div className="animate-pop py-4 text-center" role="status" aria-live="polite">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-cyan-300/10 text-cyan-300 ring-1 ring-cyan-300/30">
              <Check size={30} aria-hidden />
            </span>
            <p className="mt-4 text-lg font-bold">Apuesta registrada</p>
            <p className="mt-1 text-sm text-mute tnum">
              #{ok.id} · Cuota <b className="text-cyan-300">{ok.cuota.toFixed(2)}</b>
            </p>
            <p className="mt-2 text-xs text-mute">
              La verificaré automáticamente cuando termine el partido.
            </p>
            <div className="mt-6 flex gap-3">
              <Link href="/apuestas" className="btn btn-primary flex-1">
                Mis apuestas
              </Link>
              <button onClick={close} className="btn btn-ghost flex-1">
                Cerrar
              </button>
            </div>
          </div>
        ) : !cfg ? (
          <div className="grid grid-cols-2 gap-2.5">
            {Object.entries(MERCADOS).map(([k, m]) => (
              <button
                key={k}
                onClick={() => setMkey(k)}
                className="card card-hover p-3.5 text-left text-[13px] font-semibold"
              >
                {m.titulo}
              </button>
            ))}
          </div>
        ) : (
          <div>
            <button
              onClick={() => setMkey(null)}
              className="mb-3 flex items-center gap-1 text-xs text-mute"
            >
              <ChevronLeft size={14} aria-hidden /> {cfg.titulo}
            </button>
            <div className="space-y-2.5">
              {cfg.opciones.map((o) => {
                const p = o.fn(a.prob);
                return (
                  <button
                    key={o.key}
                    disabled={busy}
                    onClick={() => guardar(o.key)}
                    className="card card-hover flex w-full items-center justify-between p-4 text-left disabled:opacity-50"
                  >
                    <div>
                      <p className="text-[15px] font-semibold">{o.label}</p>
                      <p className="mt-0.5 text-xs text-mute tnum">
                        Probabilidad {p.toFixed(1)}%
                      </p>
                    </div>
                    <span className="flex items-center gap-2 rounded-xl bg-cyan-300/10 px-3 py-1.5 text-sm font-bold text-cyan-300 tnum">
                      {busy ? <Spinner size={12} /> : `@${probACuota(p).toFixed(2)}`}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-[11px] text-mute/70">
              Cuotas aproximadas, Full Match (90 min). No es una casa de apuestas.
            </p>
          </div>
        )}

        {err && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-red-500/10 p-3 text-center text-sm text-red-300"
          >
            {err}
          </p>
        )}
      </div>
    </div>
  );
}
