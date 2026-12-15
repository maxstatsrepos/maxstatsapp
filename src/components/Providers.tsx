"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface User {
  id: number;
  username: string | null;
}
export interface Resumen {
  aciertos: number;
  fallos: number;
  pendientes: number;
}

interface AuthCtx {
  user: User | null;
  resumen: Resumen;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}
interface InstallCtx {
  canInstall: boolean;
  installed: boolean;
  isIOS: boolean;
  install: () => Promise<void>;
}

const Auth = createContext<AuthCtx | null>(null);
const Install = createContext<InstallCtx | null>(null);

export function useAuth() {
  const ctx = useContext(Auth);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <Providers>");
  return ctx;
}
export function useInstall() {
  const ctx = useContext(Install);
  if (!ctx) throw new Error("useInstall debe usarse dentro de <Providers>");
  return ctx;
}

interface BIPEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

export default function Providers({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [resumen, setResumen] = useState<Resumen>({
    aciertos: 0,
    fallos: 0,
    pendientes: 0,
  });
  const [loading, setLoading] = useState(true);
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  const refresh = useCallback(async () => {
    const ctrl = new AbortController();
    try {
      const r = await fetch("/api/me", {
        cache: "no-store",
        signal: ctrl.signal,
      });
      const j = await r.json();
      setUser(j.user ?? null);
      if (j.resumen) setResumen(j.resumen);
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        /* offline u otro: no rompemos la UI */
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      const r = await fetch("/api/auth", { method: "DELETE" });
      if (!r.ok) throw new Error("No se pudo cerrar sesión");
      setUser(null);
      setResumen({ aciertos: 0, fallos: 0, pendientes: 0 });
    } catch {
      // Si falla, al menos limpiamos estado local; la cookie puede seguir.
      setUser(null);
      setResumen({ aciertos: 0, fallos: 0, pendientes: 0 });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIsIOS(/iphone|ipad|ipod/i.test(navigator.userAgent));

    const onBip = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BIPEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferred) return;
    try {
      await deferred.prompt();
      await deferred.userChoice;
    } catch {
      /* usuario canceló o prompt ya usado */
    } finally {
      setDeferred(null);
    }
  }, [deferred]);

  const authValue = useMemo(
    () => ({ user, resumen, loading, refresh, logout }),
    [user, resumen, loading, refresh, logout],
  );
  const installValue = useMemo(
    () => ({ canInstall: !!deferred, installed, isIOS, install }),
    [deferred, installed, isIOS, install],
  );

  return (
    <Auth.Provider value={authValue}>
      <Install.Provider value={installValue}>{children}</Install.Provider>
    </Auth.Provider>
  );
}
