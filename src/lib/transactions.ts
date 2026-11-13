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

export function seed(now = new Date()): Transaction[] {
  const d = (mBack: number, day: number) => new Date(now.getFullYear(), now.getMonth() - mBack, day).toISOString().slice(0, 10);
  const rows: [string, number, TxType, Category, string][] = [
    ["Monthly salary", 65000, "income", "Salary", d(0, 1)],
    ["Groceries", 2400, "expense", "Food", d(0, 3)],
    ["Electricity bill", 1800, "expense", "Bills", d(0, 5)],
    ["Online course", 3500, "expense", "Education", d(0, 6)],
    ["Monthly salary", 65000, "income", "Salary", d(1, 1)],
    ["Goa trip", 12000, "expense", "Travel", d(1, 14)],
    ["New shoes", 4200, "expense", "Shopping", d(1, 20)],
    ["Restaurants", 3100, "expense", "Food", d(2, 10)],
    ["Internet bill", 999, "expense", "Bills", d(2, 4)],
    ["Clothes", 5600, "expense", "Shopping", d(3, 12)],
    ["Train tickets", 2200, "expense", "Travel", d(4, 8)],
    ["Books", 1500, "expense", "Education", d(5, 18)],
  ];
  return rows.map(([title, amount, type, category, date], i) => ({ id: `seed-${i}`, title, amount, type, category, date }));
}

export const formatINR = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
