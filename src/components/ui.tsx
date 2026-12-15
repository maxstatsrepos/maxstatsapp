"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, TriangleAlert, X } from "lucide-react";

/* ------------------------------------------------------------------ Ring */
export function Ring({
  value,
  size = 96,
  stroke = 8,
  children,
  from = "#22d3ee",
  to = "#818cf8",
  colorByValue = false,
}: {
  value: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  from?: string;
  to?: string;
  /** Si true, el color cambia según el valor (rojo <40, ámbar 40–60, cyan >60). */
  colorByValue?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const [v, setV] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setV(Math.max(0, Math.min(100, value))), 80);
    return () => clearTimeout(t);
  }, [value]);

  let c1 = from;
  let c2 = to;
  if (colorByValue) {
    if (value < 40) {
      c1 = "#f87171";
      c2 = "#fb923c";
    } else if (value < 60) {
      c1 = "#fbbf24";
      c2 = "#f97316";
    } else {
      c1 = "#22d3ee";
      c2 = "#818cf8";
    }
  }

  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gid = `ring-${id}`;

  return (
    <div
      className="relative grid shrink-0 place-items-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={c1} />
            <stop offset="1" stopColor={c2} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#16213f"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * v) / 100}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.2,0.8,0.2,1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------- Bar */
export function Bar({
  value,
  color = "#22d3ee",
  height = 8,
  delay = 0,
  marker,
}: {
  value: number;
  color?: string;
  height?: number;
  delay?: number;
  /** Opcional: dibuja una línea de referencia en el porcentaje indicado. */
  marker?: number;
}) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(Math.max(0, Math.min(100, value))), 60 + delay);
    return () => clearTimeout(t);
  }, [value, delay]);

  return (
    <div
      className="relative w-full overflow-hidden rounded-full bg-ink-700"
      style={{ height }}
    >
      <div
        className="h-full rounded-full"
        style={{
          width: `${w}%`,
          background: `linear-gradient(90deg, ${color}, ${color}dd)`,
          transition: "width 0.9s cubic-bezier(0.2,0.8,0.2,1)",
          willChange: "width",
        }}
      />
      {marker != null && (
        <span
          aria-hidden
          className="absolute inset-y-0 w-px bg-white/25"
          style={{ left: `${Math.max(0, Math.min(100, marker))}%` }}
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------- ErrorBox */
export function ErrorBox({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="card animate-pop flex flex-col items-center gap-3 p-6 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-amber-300/10 text-amber-300">
        <TriangleAlert size={24} strokeWidth={1.7} />
      </span>
      <p className="text-sm text-mute">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-ghost text-sm">
          Reintentar
        </button>
      )}
    </div>
  );
}

/* ----------------------------------------------------------- SectionTitle */
export function SectionTitle({
  children,
  right,
}: {
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="label">{children}</h2>
      {right}
    </div>
  );
}

/* --------------------------------------------------------------- Spinner */
export function Spinner({ size = 14 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block animate-spin rounded-full border-2 border-current border-t-transparent align-[-2px]"
      style={{ width: size, height: size }}
    />
  );
}

/* ----------------------------------------------------------------- Toast */
type ToastItem = { id: number; text: string; kind?: "ok" | "error" };

export function useToast() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const push = (text: string, kind: ToastItem["kind"] = "ok") => {
    const id = ++counter.current;
    setItems((s) => [...s, { id, text, kind }]);
    setTimeout(() => {
      setItems((s) => s.filter((t) => t.id !== id));
    }, 2600);
  };

  const ToastHost = (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-6">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          aria-live="polite"
          className={`animate-pop pointer-events-auto flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm shadow-lg backdrop-blur ${
            t.kind === "error"
              ? "border-red-400/30 bg-red-500/10 text-red-200"
              : "border-cyan-300/30 bg-ink-800/90 text-slate-100"
          }`}
        >
          {t.kind === "error" ? <X size={15} /> : <Check size={15} />}
          {t.text}
        </div>
      ))}
    </div>
  );

  return { push, ToastHost };
}

/* ------------------------------------------------------------------ Misc */
export { hora, diaLargo, fechaLocal, fechaAjustada, tzLabel, TZ } from "@/lib/time";
