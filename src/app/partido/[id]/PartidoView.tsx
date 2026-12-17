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
      const r = await fetch(`/api/partido/${id}?liga=${liga}`, {
        cache: "no-store",
      });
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
    if (a ||
