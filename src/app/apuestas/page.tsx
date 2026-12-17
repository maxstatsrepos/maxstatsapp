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
      <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-amber-300/10">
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
      <div className="card animate
