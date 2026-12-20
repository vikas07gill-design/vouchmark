import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { api, ApiError } from "./api";
import { clearToken, getToken, setToken } from "./store";
import type { Me } from "./types";

type Auth = {
  ready: boolean;
  me: Me | null;
  reload: () => Promise<void>;
  login: (email: string, code: string, side: "job" | "hire") => Promise<void>;
  logout: () => Promise<void>;
};

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);

  const reload = useCallback(async () => {
    if (!(await getToken())) return setMe(null);
    try {
      setMe(await api<Me>("/me"));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) { await clearToken(); setMe(null); }
      else throw e;
    }
  }, []);

  // On start: swap the saved token for a fresh 30-day one, then load the account.
  useEffect(() => {
    (async () => {
      try {
        if (await getToken()) {
          const r = await api<{ token: string }>("/auth/refresh", {}).catch(() => undefined);
          if (r?.token) await setToken(r.token);
        }
        await reload();
      } catch { /* offline: screens show their own retry */ }
      setReady(true);
    })();
  }, [reload]);

  const login = useCallback(async (email: string, code: string, side: "job" | "hire") => {
    const r = await api<{ token: string }>("/auth/verify", { email, code, side, device: `${Platform.OS} app` });
    await setToken(r.token);
    await reload();
  }, [reload]);

  const logout = useCallback(async () => {
    await api("/auth/logout", {}).catch(() => undefined);
    await clearToken();
    setMe(null);
  }, []);

  return <Ctx.Provider value={{ ready, me, reload, login, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const a = useContext(Ctx);
  if (!a) throw new Error("useAuth outside AuthProvider");
  return a;
}
