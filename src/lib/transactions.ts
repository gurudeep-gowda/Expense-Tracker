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

export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function dashboardSummary(txs: Transaction[], now = new Date()) {
  const today = dateKey(now);
  const month = today.slice(0, 7);
  return {
    monthSpent: txs.filter((t) => t.type === "expense" && t.date.startsWith(month)).reduce((sum, t) => sum + t.amount, 0),
    todaySpent: txs.filter((t) => t.type === "expense" && t.date === today).reduce((sum, t) => sum + t.amount, 0),
    transactionCount: txs.length,
  };
}

export interface TransactionFilters {
  search: string;
  category: Category | "All";
  fromDate: string;
  toDate: string;
}

export function filterTransactions(txs: Transaction[], filters: TransactionFilters) {
  const query = filters.search.trim().toLowerCase();
  return txs.filter((t) => {
    if (query && !`${t.title} ${t.category}`.toLowerCase().includes(query)) return false;
    if (filters.category !== "All" && t.category !== filters.category) return false;
    if (filters.fromDate && t.date < filters.fromDate) return false;
    if (filters.toDate && t.date > filters.toDate) return false;
    return true;
  });
}

export function budgetProgress(spent: number, budget: number) {
  if (!(budget > 0)) return { percent: 0, barPercent: 0, tone: "normal" as const, exceeded: false };
  const percent = (spent / budget) * 100;
  return {
    percent,
    barPercent: Math.min(100, Math.max(0, percent)),
    tone: percent >= 100 ? ("limit" as const) : percent >= 80 ? ("warning" as const) : ("normal" as const),
    exceeded: spent > budget,
  };
}

export function createSampleExpenses(now = new Date()): Transaction[] {
  const samples: { title: string; amount: number; category: Category; daysAgo: number }[] = [
    { title: "Weekly groceries", amount: 840, category: "Food", daysAgo: 0 },
    { title: "Metro card recharge", amount: 300, category: "Travel", daysAgo: 1 },
    { title: "Team lunch", amount: 620, category: "Food", daysAgo: 2 },
    { title: "Electricity bill", amount: 1450, category: "Bills", daysAgo: 3 },
    { title: "Running shoes", amount: 2499, category: "Shopping", daysAgo: 5 },
    { title: "Online design course", amount: 1299, category: "Education", daysAgo: 8 },
    { title: "Movie snacks", amount: 450, category: "Food", daysAgo: 12 },
    { title: "Monthly bus pass", amount: 750, category: "Travel", daysAgo: 16 },
    { title: "Phone bill", amount: 499, category: "Bills", daysAgo: 22 },
    { title: "Household supplies", amount: 980, category: "Shopping", daysAgo: 30 },
    { title: "Technical books", amount: 640, category: "Education", daysAgo: 38 },
    { title: "Weekend train tickets", amount: 1100, category: "Travel", daysAgo: 47 },
    { title: "Dinner with friends", amount: 760, category: "Food", daysAgo: 58 },
    { title: "Water bill", amount: 380, category: "Bills", daysAgo: 70 },
    { title: "Study materials", amount: 520, category: "Education", daysAgo: 85 },
  ];
  return samples.map((sample) => {
    const date = new Date(now);
    date.setDate(now.getDate() - sample.daysAgo);
    return { id: crypto.randomUUID(), title: sample.title, amount: sample.amount, type: "expense", category: sample.category, date: dateKey(date) };
  });
}

export function expensesToCsv(txs: Transaction[]) {
  const escapeCell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const rows = txs.filter((t) => t.type === "expense").map((t) => [t.title, t.amount, t.category, t.date]);
  return [["Title", "Amount (INR)", "Category", "Date"], ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

export interface SavingsGoal { id: string; name: string; target: number; saved: number; }

export function goalProgress(goal: Pick<SavingsGoal, "target" | "saved">) {
  if (!(goal.target > 0)) return { percent: 0, barPercent: 0, reached: false, remaining: 0 };
  const percent = (goal.saved / goal.target) * 100;
  return { percent, barPercent: Math.min(100, Math.max(0, percent)), reached: goal.saved >= goal.target, remaining: Math.max(0, goal.target - goal.saved) };
}

export function addToGoal(goals: SavingsGoal[], id: string, amount: number) {
  if (!(amount > 0)) return goals;
  return goals.map((g) => (g.id === id ? { ...g, saved: g.saved + amount } : g));
}
