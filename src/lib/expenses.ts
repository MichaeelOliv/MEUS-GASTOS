import { useCallback, useEffect, useState } from "react";

export type Expense = {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: string; // yyyy-mm-dd
};

export const CATEGORIES = [
  "Alimentação",
  "Transporte",
  "Moradia",
  "Saúde",
  "Lazer",
  "Educação",
  "Cartão de crédito",
  "Outros",
] as const;

const KEY = "gastos.v1";

export function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

const INCOME_KEY = "gastos.income.v1";

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [income, setIncome] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setExpenses(JSON.parse(raw));
      const inc = localStorage.getItem(INCOME_KEY);
      if (inc) setIncome(Number(inc) || 0);
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(expenses));
  }, [expenses, loaded]);

  useEffect(() => {
    if (loaded) localStorage.setItem(INCOME_KEY, String(income));
  }, [income, loaded]);

  const add = useCallback((e: Omit<Expense, "id">) => {
    setExpenses((prev) => [{ ...e, id: crypto.randomUUID() }, ...prev]);
  }, []);

  const remove = useCallback((id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }, []);

  return { expenses, add, remove, loaded, income, setIncome };
}

