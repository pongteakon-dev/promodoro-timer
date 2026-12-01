import { Frame, primaryButton } from "@mockup/ui";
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
import { getMe, type User } from "./api";

interface Auth {
  user: User | null;
  status: "loading" | "ready" | "error";
  setUser: (user: User | null) => void;
  refresh: () => Promise<void>;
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

  const latest = useRef(0);

  const setUser = useCallback((next: User | null) => {
    latest.current += 1;
    setUserState(next);
    setStatus("ready");
  }, []);

  const refresh = useCallback(async () => {
    latest.current += 1;
    const request = latest.current;
    try {
      const me = await getMe();
      if (request === latest.current) setUser(me);
    } catch {
      if (request === latest.current) setStatus("error");
    }
  }, [setUser]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return <AuthContext value={{ user, status, setUser, refresh }}>{children}</AuthContext>;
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
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

export function RequireUsername() {
  const { user } = useAuth();
  return user?.needs_username ? <Navigate to="/welcome" replace /> : <Outlet />;
}

export function GuestOnly() {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : <Outlet />;
}
