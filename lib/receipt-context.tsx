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

export const VERKSAMHETER = [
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

interface ReceiptContextValue {
  receipts: Receipt[];
  isLoading: boolean;
  addReceipt: (receipt: Omit<Receipt, "id" | "date" | "status">) => Promise<void>;
  updateReceipt: (id: string, updates: Partial<Receipt>) => Promise<void>;
  deleteReceipt: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  pendingCount: number;
}

const ReceiptContext = createContext<ReceiptContextValue | null>(null);

export function ReceiptProvider({ children }: { children: ReactNode }) {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadReceipts();
  }, []);

  const loadReceipts = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        setReceipts(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load receipts:", e);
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
  }, []);

  const pendingCount = useMemo(() => receipts.filter((r) => r.status === "pending").length, [receipts]);

  const value = useMemo(
    () => ({ receipts, isLoading, addReceipt, updateReceipt, deleteReceipt, clearAll, pendingCount }),
    [receipts, isLoading, addReceipt, updateReceipt, deleteReceipt, clearAll, pendingCount]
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
