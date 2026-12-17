"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, ChevronLeft, Bot, LogIn, UserPlus } from "lucide-react";
import { Logo } from "@/components/AppShell";
import { useAuth } from "@/components/Providers";

type Tab = "login" | "register" | "bot";

export default function Entrar() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [tab, setTab] = useState<Tab>("login");
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [acepto, setAcepto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const mode = tab === "bot" ? "set-password" : tab;
      const r = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, userId, password, acepto }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "No se pudo entrar");
      await refresh();
      const next = new URLSearchParams(window.location.search).get("next");
      const safeNext =
        next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
      router.replace(safeNext);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const tabs: [Tab, string, typeof LogIn][] = [
    ["login", "Iniciar sesión", LogIn],
    ["register", "Crear cuenta", UserPlus],
    ["bot", "Soy del bot", Bot],
  ];

  return (
    <div className="safe-t flex min-h-dvh flex-col px-6 pb-10 pt-6">
      <Link href="/" className="inline-flex w-fit items-center gap-1 text-sm text-mute">
        <ChevronLeft size={16} aria-hidden /> Inicio
      </Link>

      <div className="animate-fade-up mt-10 flex flex-col items-center text-center">
        <div className="animate-float">
          <Logo size={76} />
        </div>
        <h1 className="mt-5 text-3xl font-bold tracking-tight">
          Max<span className="text-coral">Stats</span>
        </h1>
        <p className="mt-2 max-w-[280px] text-sm text-mute">
          Tu analista de confianza. Gratis, con datos y sin humo.
        </p>
      </div>

      <div className="card animate-fade-up mt-9 p-5" style={{ animationDelay: "80ms" }}>
        <div className="relative mb-5 grid grid-cols-3 rounded-2xl bg-ink-900 p-1">
          <span
            className="absolute inset-y-1 left-1 w-[calc(33.333%-0.25rem)] rounded-xl bg-coral/10 ring-1 ring-coral/25 transition-transform duration-300"
            style={{
              transform: `translateX(${
                tab === "login" ? 0 : tab === "register" ? 100 : 200
              }%)`,
            }}
          />
          {tabs.map(([k, l, Icon]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setTab(k);
                setErr(null);
              }}
              className={`relative z-10 flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-semibold ${
                tab === k ? "text-coral" : "text-mute"
              }`}
            >
              <Icon size={14} aria-hidden /> {l}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label mb-2 block">Tu ID de Telegram</label>
            <input
              className="input text-lg tracking-wider"
              inputMode="numeric"
              placeholder="123456789"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              autoComplete="username"
            />
            <p className="mt-2.5 text-xs leading-relaxed text-mute">
              Escribe <b className="text-slate-300">/whoami</b> en el bot de Telegram para ver tu ID.
            </p>
          </div>

          <div>
            <label className="label mb-2 block">
              {tab === "login" ? "Contraseña" : "Crea una contraseña"}
            </label>
            <input
              className="input"
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={tab === "login" ? "current-password" : "new-password"}
            />
          </div>

          {(tab === "register" || tab === "bot") && (
            <label className="flex items-start gap-3 text-xs leading-relaxed text-mute">
              <input
                type="checkbox"
                checked={acepto}
                onChange={(e) => setAcepto(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-coral"
              />
              <span>
                Soy mayor de edad y acepto los{" "}
                <Link href="/terminos" className="font-semibold text-coral underline">
                  términos
                </Link>
                .
              </span>
            </label>
          )}

          {err && (
            <p className="rounded-xl bg-red-500/10 p-3 text-center text-sm text-red-300">
              {err}
            </p>
          )}

          <button
            className="btn btn-primary w-full py-4"
            disabled={
              busy ||
              !userId ||
              password.length < 6 ||
              ((tab === "register" || tab === "bot") && !acepto)
            }
          >
            {busy
              ? "Entrando…"
              : tab === "login"
                ? "Iniciar sesión"
                : tab === "register"
                  ? "Crear cuenta"
                  : "Crear contraseña y entrar"}
            {!busy && <ArrowRight size={17} aria-hidden />}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-[11px] text-mute/70">
        Puedes explorar ligas y análisis sin cuenta. La cuenta solo guarda tus apuestas.
      </p>
    </div>
  );
}
