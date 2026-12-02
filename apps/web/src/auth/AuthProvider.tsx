import { Frame, primaryButton, resetEditor } from "@mockup/ui";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Navigate, Outlet } from "react-router";
import { getMe, logout, session, type User } from "./api";

interface Auth {
  user: User | null;
  status: "loading" | "ready" | "error";
  wasLoggedOut: boolean;
  setUser: (user: User | null) => void;
  updateUser: (id: string, change: (user: User) => User) => void;
  refresh: () => Promise<User | null | undefined>;
  logOut: () => Promise<void>;
  clearLoggedOut: () => void;
}

const AuthContext = createContext<Auth | null>(null);

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth() must be used inside <AuthProvider>");
  return auth;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [status, setStatus] = useState<Auth["status"]>("loading");
  const [wasLoggedOut, setWasLoggedOut] = useState(false);

  const latest = useRef(0);
  const refreshing = useRef(0);
  const leaving = useRef(false);

  const clearLoggedOut = useCallback(() => setWasLoggedOut(false), []);

  const setUser = useCallback((next: User | null) => {
    const id = next?.id ?? null;
    if (session.userId !== id) resetEditor();
    session.userId = id;
    latest.current += 1;
    setUserState(next);
    setStatus("ready");
    setWasLoggedOut(false);
  }, []);

  const updateUser = useCallback((id: string, change: (user: User) => User) => {
    if (leaving.current) return;
    setUserState((current) => (current?.id === id ? change(current) : current));
  }, []);

  const adopt = useCallback(
    (next: User | null) => {
      const lost = Boolean(session.userId) && !next && !leaving.current;
      setUser(next);
      setWasLoggedOut(lost);
    },
    [setUser],
  );

  const load = useCallback(
    async (background: boolean) => {
      latest.current += 1;
      const request = latest.current;
      refreshing.current += 1;
      try {
        const me = await getMe();
        if (request === latest.current) adopt(me);
        return me;
      } catch {
        if (request !== latest.current) return;
        setStatus((now) => (background && now === "ready" ? now : "error"));
      } finally {
        refreshing.current -= 1;
      }
    },
    [adopt],
  );

  const refresh = useCallback(() => load(false), [load]);

  const refreshInBackground = useCallback(() => {
    if (!refreshing.current) load(true);
  }, [load]);

  const logOut = useCallback(async () => {
    if (leaving.current) return;
    leaving.current = true;
    try {
      await logout();
      setUser(null);
    } catch (error) {
      if (session.userId) {
        refreshInBackground();
        throw error;
      }
    } finally {
      leaving.current = false;
    }
  }, [setUser, refreshInBackground]);

  useEffect(() => {
    session.onChange = adopt;
    refresh();
  }, [adopt, refresh]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshInBackground();
    };
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) refreshInBackground();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onShow);
    };
  }, [refreshInBackground]);

  const auth = { user, status, wasLoggedOut, setUser, updateUser, refresh, logOut, clearLoggedOut };
  return <AuthContext value={auth}>{children}</AuthContext>;
}

function ServerUnreachable() {
  const { refresh } = useAuth();
  return (
    <Frame>
      <div className="flex flex-col items-center gap-4 text-center">
        <h1 className="title text-[1.75rem]">Can't reach the server</h1>
        <p className="text-ink-soft">Check your connection, then try again.</p>
        <button type="button" onClick={refresh} className={`${primaryButton} mt-2`}>
          Try again
        </button>
      </div>
    </Frame>
  );
}

export function RequireUser() {
  const { user, status } = useAuth();
  if (status === "loading") return <div className="min-h-dvh" aria-busy="true" />;
  if (status === "error") return <ServerUnreachable />;
  return user ? <Outlet key={user.id} /> : <Navigate to="/login" replace />;
}

export function RequireUsername() {
  const { user } = useAuth();
  return user?.needs_username ? <Navigate to="/welcome" replace /> : <Outlet />;
}

export function GuestOnly() {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : <Outlet />;
}
