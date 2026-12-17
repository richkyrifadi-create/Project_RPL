import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { IsSessionRejected, ServerUnavailableMessage, TokenChangeActionFor, type LoginRequest, type LoginResponse, type User } from "@praditacare/shared";
import { Api, ApiError, GetToken, OnUnauthorized, TokenKey } from "../api/Client";

interface AuthState {
  User: User | null;
  IsLoading: boolean;
  /** Terisi bila sesi tidak dapat diperiksa karena server/database sedang bermasalah (bukan karena sesi tidak berlaku). */
  ConnectionError: string | null;
  Retry: () => void;
  Login: (request: LoginRequest) => Promise<User>;
  Logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

/** Dipakai juga setelah ganti password: API mengirim token baru karena token lama tidak berlaku lagi. */
export function SaveToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TokenKey, token);
    else localStorage.removeItem(TokenKey);
  } catch {
    return;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const Logout = useCallback(() => {
    SaveToken(null);
    setUser(null);
  }, []);

  const LoadSession = useCallback(() => {
    if (!GetToken()) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setConnectionError(null);
    Api.Get<User>("/auth/me")
      .then(setUser)
      .catch((err) => {
        // Hanya 401 yang berarti sesi tidak berlaku. Server/database mati sementara tidak boleh menghapus token (issue #46).
        if (err instanceof ApiError && IsSessionRejected(err.Status)) SaveToken(null);
        else setConnectionError(ServerUnavailableMessage);
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    OnUnauthorized(Logout);
    LoadSession();
  }, [Logout, LoadSession]);

  useEffect(() => {
    // Token dipakai bersama semua tab: ikuti login/logout dari tab lain agar menu dan token selalu milik akun yang sama.
    const HandleStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage) return;
      const action = TokenChangeActionFor(event.key, TokenKey, event.oldValue, event.newValue);
      if (action === "Logout") setUser(null);
      if (action === "Reload") LoadSession();
    };
    window.addEventListener("storage", HandleStorage);
    return () => window.removeEventListener("storage", HandleStorage);
  }, [LoadSession]);

  const Login = useCallback(async (request: LoginRequest) => {
    const response = await Api.Send<LoginResponse>("POST", "/auth/login", request);
    SaveToken(response.AccessToken);
    setConnectionError(null);
    setUser(response.User);
    return response.User;
  }, []);

  return <AuthContext.Provider value={{ User: user, IsLoading: isLoading, ConnectionError: connectionError, Retry: LoadSession, Login, Logout }}>{children}</AuthContext.Provider>;
}

export function UseAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error("UseAuth harus dipakai di dalam AuthProvider");
  return context;
}

export function HomePathFor(user: User): string {
  if (user.Role === "STUDENT") return "/tiket-saya";
  if (user.Role === "STAFF") return "/antrian";
  return "/dashboard";
}
