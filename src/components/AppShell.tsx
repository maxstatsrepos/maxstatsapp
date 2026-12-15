"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUserRound, House, Ticket, Trophy } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "./Providers";

const TABS = [
  { href: "/", label: "Inicio", icon: House, match: (p: string) => p === "/" },
  {
    href: "/ligas",
    label: "Ligas",
    icon: Trophy,
    match: (p: string) => p.startsWith("/ligas") || p.startsWith("/partido"),
  },
  {
    href: "/apuestas",
    label: "Apuestas",
    icon: Ticket,
    match: (p: string) => p.startsWith("/apuestas"),
  },
  {
    href: "/perfil",
    label: "Perfil",
    icon: CircleUserRound,
    match: (p: string) => p.startsWith("/perfil") || p.startsWith("/terminos"),
  },
];

const BARE_ROUTES = ["/entrar"];

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#67e8f9" />
          <stop offset="1" stopColor="#818cf8" />
        </linearGradient>
      </defs>
      <path
        d="M146 352 L146 160 L256 272 L366 160 L366 352"
        fill="none"
        stroke="url(#lg)"
        strokeWidth="44"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="256" cy="400" r="19" fill="#67e8f9" />
    </svg>
  );
}

function Avatar({ name }: { name: string | null }) {
  const initial = name ? Array.from(name)[0]?.toUpperCase() : "U";
  return (
    <span
      aria-hidden
      className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-cyan-300/20 to-indigo-400/20 text-[11px] font-bold text-cyan-300 ring-1 ring-cyan-300/20"
    >
      {initial}
    </span>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname() ?? "/";
  const { user } = useAuth();
  const bare = BARE_ROUTES.some((r) => path.startsWith(r));
  const idx = TABS.findIndex((t) => t.match(path));
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="mx-auto min-h-dvh w-full max-w-xl">
      {!bare && (
        <header
          className={`safe-t sticky top-0 z-30 bg-ink-950/75 backdrop-blur-xl transition-[border-color,padding] duration-200 ${
            scrolled ? "border-b border-line/80" : "border-b border-transparent"
          }`}
        >
          <div
            className={`flex items-center justify-between px-5 transition-[padding] duration-200 ${
              scrolled ? "py-2" : "py-3"
            }`}
          >
            <Link href="/" className="flex items-center gap-2.5">
              <Logo size={scrolled ? 26 : 30} />
              <span className="text-[17px] font-bold tracking-tight">
                Max<span className="text-cyan-300">Stats</span>
              </span>
            </Link>
            {user ? (
              <Link
                href="/perfil"
                className="flex items-center gap-2 rounded-full border border-line bg-ink-800/70 py-1 pl-1 pr-3 text-xs font-medium text-mute"
              >
                <Avatar name={user.username} />
                <span className="max-w-[10ch] truncate">
                  {user.username ? `@${user.username}` : "Mi cuenta"}
                </span>
              </Link>
            ) : (
              <Link
                href="/entrar"
                className="rounded-full bg-cyan-300/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-300"
              >
                Entrar
              </Link>
            )}
          </div>
        </header>
      )}

      <main className={bare ? "" : "px-5 pb-32 pt-5"}>{children}</main>

      {!bare && (
        <nav className="safe-b fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-xl px-4 pb-3">
          <div className="relative grid grid-cols-4 rounded-3xl border border-line bg-ink-900/85 p-1.5 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.8)] backdrop-blur-xl">
            {idx >= 0 && (
              <span
                aria-hidden
                className="absolute inset-y-1.5 left-1.5 w-[calc((100%-0.75rem)/4)] rounded-2xl bg-cyan-300/10 ring-1 ring-cyan-300/25 transition-transform duration-300 ease-out"
                style={{ transform: `translateX(${idx * 100}%)` }}
              />
            )}
            {TABS.map((t, i) => {
              const Icon = t.icon;
              const active = i === idx;
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative z-10 flex flex-col items-center gap-1 py-2.5 text-[11px] transition-colors ${
                    active ? "font-bold text-cyan-300" : "font-semibold text-mute"
                  }`}
                >
                  <Icon
                    size={21}
                    strokeWidth={active ? 2.2 : 1.7}
                    className={active ? "scale-110 transition-transform" : "transition-transform"}
                  />
                  {t.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
