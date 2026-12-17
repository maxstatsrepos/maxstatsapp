"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { emblemaUrl, getCompeticion } from "@/lib/competitions";
import Crest from "@/components/Crest";
import { ErrorBox } from "@/components/ui";
import { diaLargo, hora } from "@/lib/time";

interface P {
  id: number;
  utcDate: string;
  home: string;
  away: string;
  homeCrest: string | null;
  awayCrest: string | null;
}

export default function LigaDetalle() {
  const { id } = useParams<{ id: string }>();
  const comp = getCompeticion(id);
  const [data, setData] = useState<{ origen: string; partidos: P[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setData(null);
    try {
      const r = await fetch(`/api/ligas/${id}`, { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "No se pudo cargar");
      setData(j);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const grupos: Record<string, P[]> = {};
  data?.partidos.forEach((p) => {
    (grupos[diaLargo(p.utcDate)] ??= []).push(p);
  });

  return (
    <div>
      <Link
        href="/ligas"
        className="mb-4 inline-flex items-center gap-1 text-sm text-mute"
      >
        <ChevronLeft size={16} aria-hidden /> Ligas
      </Link>
      <div className="flex items-center gap-4">
        {comp && <Crest src={emblemaUrl(comp.code)} name={comp.nombre} size={58} />}
        <div>
          <h1 className="text-2xl font-bold leading-tight tracking-tight">
            {comp?.nombre ?? "Competición"}
          </h1>
          <p className="text-sm text-mute">{comp?.pais ?? ""}</p>
        </div>
      </div>

      <div className="mt-6 space-y-6">
        {error && <ErrorBox message={error} onRetry={load} />}

        {!data && !error && (
          <>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="space-y-2.5">
                <div className="skeleton skeleton-line w-24" />
                <div className="card space-y-3 p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="skeleton skeleton-circle h-[30px] w-[30px]" />
                    <div className="skeleton skeleton-line w-1/2" />
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="skeleton skeleton-circle h-[30px] w-[30px]" />
                    <div className="skeleton skeleton-line w-1/3" />
                  </div>
                </div>
              </div>
            ))}
            <p className="text-center text-xs text-mute">Buscando partidos…</p>
          </>
        )}

        {data && data.partidos.length === 0 && (
          <div className="card p-6 text-center text-sm text-mute">
            No hay partidos próximos en esta competición.
          </div>
        )}

        {Object.entries(grupos).map(([dia, ps]) => (
          <section key={dia}>
            <h2 className="label mb-3 capitalize">{dia}</h2>
            <div className="space-y-2.5">
              {ps.map((p, i) => (
                <Link
                  key={p.id}
                  href={`/partido/${p.id}?liga=${id}`}
                  className="card card-hover animate-fade-up flex items-center gap-3 p-3.5"
                  style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    <div className="flex items-center gap-3">
                      <Crest src={p.homeCrest} name={p.home} size={30} />
                      <span className="truncate text-sm font-semibold">{p.home}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Crest src={p.awayCrest} name={p.away} size={30} />
                      <span className="truncate text-sm font-semibold">{p.away}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-bold text-coral tnum">
                      {hora(p.utcDate)}
                    </p>
                    <p className="text-[10px] uppercase tracking-widest text-mute">
                      local
                    </p>
                  </div>
                  <ChevronRight size={16} className="text-mute" aria-hidden />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
