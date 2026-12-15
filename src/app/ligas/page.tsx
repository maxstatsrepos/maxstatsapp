"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { COMPETICIONES, emblemaUrl } from "@/lib/competitions";
import Crest from "@/components/Crest";

export default function Ligas() {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Competiciones</h1>
      <p className="mt-1 text-sm text-mute">Elige un torneo para ver los próximos partidos.</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {COMPETICIONES.map((c, i) => (
          <Link
            key={c.id}
            href={`/ligas/${c.id}`}
            className="card card-hover animate-fade-up group relative flex flex-col gap-4 p-4"
            style={{ animationDelay: `${i * 35}ms` }}
          >
            <Crest src={emblemaUrl(c.code)} name={c.nombre} size={52} />
            <div>
              <p className="text-[15px] font-semibold leading-tight">{c.nombre}</p>
              <p className="mt-0.5 text-xs text-mute">{c.pais}</p>
            </div>
            <ChevronRight
              size={16}
              className="absolute right-4 top-4 text-mute transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-300"
            />
          </Link>
        ))}
      </div>
    </div>
  );
}
