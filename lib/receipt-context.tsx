import { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";

export interface Receipt {
  id: string;
  imageUri: string;
  amount: number;
  store: string;
  verksamhet: string;
  person: string;
  comment: string;
  date: string;
  status: "pending" | "approved" | "archived";
}

export interface RegisteredUser {
  id: string;
  name: string;
  email: string;
  joinedDate: string;
}

const DEFAULT_VERKSAMHETER = [
  "Fredagsboll",
  "FoodFactory",
  "DIY",
  "Dans",
  "Gym",
  "Bulle & Snack",
];

export const PERSONAL = [
  "Gera",
  "Sammy",
  "Mine",
  "Haniah",
  "Robel",
  "Maiwand",
  "Bana",
  "Katarina",
  "Abdi",
];

const STORAGE_KEY = "@fryshuset_receipts";
const VERKSAMHETER_KEY = "@fryshuset_verksamheter";
const USERS_KEY = "@fryshuset_users";
const INVITE_CODES_KEY = "@fryshuset_invite_codes";

export type InviteRole = "admin" | "staff";

export interface InviteCode {
  code: string;
  createdAt: string;
  used: boolean;
  usedBy?: string;
  role: InviteRole;
}

interface ReceiptContextValue {
  receipts: Receipt[];
  isLoading: boolean;
  addReceipt: (receipt: Omit<Receipt, "id" | "date" | "status">) => Promise<void>;
  updateReceipt: (id: string, updates: Partial<Receipt>) => Promise<void>;
  deleteReceipt: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  pendingCount: number;
  verksamheter: string[];
  addVerksamhet: (name: string) => Promise<void>;
  removeVerksamhet: (name: string) => Promise<void>;
  registeredUsers: RegisteredUser[];
  addRegisteredUser: (name: string, email: string) => Promise<void>;
  removeRegisteredUser: (id: string) => Promise<void>;
  inviteCodes: InviteCode[];
  generateInviteCode: (role: InviteRole) => Promise<string>;
  removeInviteCode: (code: string) => Promise<void>;
}

const ReceiptContext = createContext<ReceiptContextValue | null>(null);

export function ReceiptProvider({ children }: { children: ReactNode }) {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [verksamheter, setVerksamheter] = useState<string[]>(DEFAULT_VERKSAMHETER);
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUser[]>([]);
  const [inviteCodes, setInviteCodes] = useState<InviteCode[]>([]);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      const [storedReceipts, storedVerk, storedUsers, storedCodes] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY),
        AsyncStorage.getItem(VERKSAMHETER_KEY),
        AsyncStorage.getItem(USERS_KEY),
        AsyncStorage.getItem(INVITE_CODES_KEY),
      ]);
      if (storedReceipts) setReceipts(JSON.parse(storedReceipts));
      if (storedVerk) setVerksamheter(JSON.parse(storedVerk));
      if (storedUsers) setRegisteredUsers(JSON.parse(storedUsers));
      if (storedCodes) setInviteCodes(JSON.parse(storedCodes));
    } catch (e) {
      console.error("Failed to load data:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const saveReceipts = async (updated: Receipt[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setReceipts(updated);
    } catch (e) {
      console.error("Failed to save receipts:", e);
    }
  };

  const addReceipt = useCallback(async (receipt: Omit<Receipt, "id" | "date" | "status">) => {
    const newReceipt: Receipt = {
      ...receipt,
      id: Crypto.randomUUID(),
      date: new Date().toISOString(),
      status: "pending",
    };
    const updated = [newReceipt, ...receipts];
    await saveReceipts(updated);
  }, [receipts]);

  const updateReceipt = useCallback(async (id: string, updates: Partial<Receipt>) => {
    const updated = receipts.map((r) => (r.id === id ? { ...r, ...updates } : r));
    await saveReceipts(updated);
  }, [receipts]);

  const deleteReceipt = useCallback(async (id: string) => {
    const updated = receipts.filter((r) => r.id !== id);
    await saveReceipts(updated);
  }, [receipts]);

  const clearAll = useCallback(async () => {
    await saveReceipts([]);
    setVerksamheter(DEFAULT_VERKSAMHETER);
    setRegisteredUsers([]);
    setInviteCodes([]);
    await AsyncStorage.multiRemove([VERKSAMHETER_KEY, USERS_KEY, INVITE_CODES_KEY]);
  }, []);

  const addVerksamhet = useCallback(async (name: string) => {
    const updated = [...verksamheter, name];
    setVerksamheter(updated);
    await AsyncStorage.setItem(VERKSAMHETER_KEY, JSON.stringify(updated));
  }, [verksamheter]);

  const removeVerksamhet = useCallback(async (name: string) => {
    const updated = verksamheter.filter((v) => v !== name);
    setVerksamheter(updated);
    await AsyncStorage.setItem(VERKSAMHETER_KEY, JSON.stringify(updated));
  }, [verksamheter]);

  const addRegisteredUser = useCallback(async (name: string, email: string) => {
    const newUser: RegisteredUser = {
      id: Crypto.randomUUID(),
      name,
      email,
      joinedDate: new Date().toISOString(),
    };
    const updated = [...registeredUsers, newUser];
    setRegisteredUsers(updated);
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(updated));
  }, [registeredUsers]);

  const removeRegisteredUser = useCallback(async (id: string) => {
    const updated = registeredUsers.filter((u) => u.id !== id);
    setRegisteredUsers(updated);
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(updated));
  }, [registeredUsers]);

  const generateInviteCode = useCallback(async (role: InviteRole = "staff") => {
    const code = Crypto.randomUUID().substring(0, 8).toUpperCase();
    const newCode: InviteCode = {
      code,
      createdAt: new Date().toISOString(),
      used: false,
      role,
    };
    const updated = [newCode, ...inviteCodes];
    setInviteCodes(updated);
    await AsyncStorage.setItem(INVITE_CODES_KEY, JSON.stringify(updated));
    return code;
  }, [inviteCodes]);

  const removeInviteCode = useCallback(async (code: string) => {
    const updated = inviteCodes.filter((c) => c.code !== code);
    setInviteCodes(updated);
    await AsyncStorage.setItem(INVITE_CODES_KEY, JSON.stringify(updated));
  }, [inviteCodes]);

  const pendingCount = useMemo(() => receipts.filter((r) => r.status === "pending").length, [receipts]);

  const value = useMemo(
    () => ({
      receipts, isLoading, addReceipt, updateReceipt, deleteReceipt, clearAll, pendingCount,
      verksamheter, addVerksamhet, removeVerksamhet,
      registeredUsers, addRegisteredUser, removeRegisteredUser,
      inviteCodes, generateInviteCode, removeInviteCode,
    }),
    [receipts, isLoading, addReceipt, updateReceipt, deleteReceipt, clearAll, pendingCount,
      verksamheter, addVerksamhet, removeVerksamhet,
      registeredUsers, addRegisteredUser, removeRegisteredUser,
      inviteCodes, generateInviteCode, removeInviteCode]
  );

  return <ReceiptContext.Provider value={value}>{children}</ReceiptContext.Provider>;
}

export function useReceipts() {
  const context = useContext(ReceiptContext);
  if (!context) {
    throw new Error("useReceipts must be used within a ReceiptProvider");
  }
  return context;
}
