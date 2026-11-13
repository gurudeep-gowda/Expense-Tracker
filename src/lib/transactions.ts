import { UtensilsCrossed, Plane, ShoppingBag, Receipt, Wallet, GraduationCap, type LucideIcon } from "lucide-react";

export type Category = "Food" | "Travel" | "Shopping" | "Bills" | "Salary" | "Education";
export type TxType = "income" | "expense";
export interface Transaction { id: string; title: string; amount: number; type: TxType; category: Category; date: string; }

export const CATEGORIES: Record<Category, { icon: LucideIcon; color: string; bg: string }> = {
  Food: { icon: UtensilsCrossed, color: "text-cat-food", bg: "bg-cat-food/15" },
  Travel: { icon: Plane, color: "text-cat-travel", bg: "bg-cat-travel/15" },
  Shopping: { icon: ShoppingBag, color: "text-cat-shopping", bg: "bg-cat-shopping/15" },
  Bills: { icon: Receipt, color: "text-cat-bills", bg: "bg-cat-bills/15" },
  Salary: { icon: Wallet, color: "text-cat-salary", bg: "bg-cat-salary/15" },
  Education: { icon: GraduationCap, color: "text-cat-education", bg: "bg-cat-education/15" },
};

export function totals(txs: Transaction[]) {
  const income = txs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  return { income, expense, balance: income - expense };
}

export function monthlyExpenses(txs: Transaction[], months = 6, now = new Date()) {
  const out: { month: string; key: string; total: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, month: d.toLocaleString("en", { month: "short" }), total: 0 });
  }
  for (const t of txs) {
    if (t.type !== "expense") continue;
    const m = out.find((o) => o.key === t.date.slice(0, 7));
    if (m) m.total += t.amount;
  }
  return out;
}

export function spendingByCategory(txs: Transaction[]) {
  const map = new Map<Category, number>();
  for (const t of txs) if (t.type === "expense") map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
  return [...map].map(([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total);
}

export const formatINR = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
