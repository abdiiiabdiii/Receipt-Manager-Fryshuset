import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const SESSION_KEY = "@fryshuset_session";
const INVITE_CODES_KEY = "@fryshuset_invite_codes";

export type UserRole = "admin" | "staff";

export interface CurrentUser {
  name: string;
  role: UserRole;
}

interface AuthContextValue {
  currentUser: CurrentUser | null;
  isLoggedIn: boolean;
  isAuthLoading: boolean;
  login: (name: string, code: string) => Promise<{ success: boolean; error?: string }>;
  loginAsFirstAdmin: (name: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    loadSession();
  }, []);

  const loadSession = async () => {
    try {
      const stored = await AsyncStorage.getItem(SESSION_KEY);
      if (stored) setCurrentUser(JSON.parse(stored));
    } catch {}
    setIsAuthLoading(false);
  };

  const login = useCallback(async (name: string, code: string): Promise<{ success: boolean; error?: string }> => {
    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();

    if (!trimmedName) return { success: false, error: "Ange ditt namn." };
    if (!trimmedCode) return { success: false, error: "Ange inbjudningskod." };

    // Bootstrap admin code — always valid, grants admin access
    if (trimmedCode === "FRYS2026") {
      const user: CurrentUser = { name: trimmedName, role: "admin" };
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
      setCurrentUser(user);
      return { success: true };
    }

    try {
      const stored = await AsyncStorage.getItem(INVITE_CODES_KEY);
      const codes: Array<{ code: string; used: boolean; role: UserRole }> = stored ? JSON.parse(stored) : [];

      const match = codes.find((c) => c.code === trimmedCode);
      if (!match) return { success: false, error: "Ogiltig inbjudningskod." };
      if (match.used) return { success: false, error: "Koden är redan använd." };

      const updatedCodes = codes.map((c) =>
        c.code === trimmedCode ? { ...c, used: true, usedBy: trimmedName } : c
      );
      await AsyncStorage.setItem(INVITE_CODES_KEY, JSON.stringify(updatedCodes));

      const user: CurrentUser = { name: trimmedName, role: match.role };
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
      setCurrentUser(user);
      return { success: true };
    } catch {
      return { success: false, error: "Något gick fel. Försök igen." };
    }
  }, []);

  const loginAsFirstAdmin = useCallback(async (name: string) => {
    const user: CurrentUser = { name: name.trim(), role: "admin" };
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
    setCurrentUser(user);
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    setCurrentUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isLoggedIn: !!currentUser,
        isAuthLoading,
        login,
        loginAsFirstAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
