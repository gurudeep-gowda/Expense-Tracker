import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, Cell, Pie, PieChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Database,
  Download,
  FilterX,
  Inbox,
  Moon,
  PiggyBank,
  Plus,
  Receipt,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { GoalsSection } from "@/components/GoalsSection";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  budgetProgress,
  CATEGORIES,
  createSampleExpenses,
  dashboardSummary,
  dateKey,
  expensesToCsv,
  filterTransactions,
  formatINR,
  monthlyExpenses,
  spendingByCategory,
  totals,
  type Category,
  type Transaction,
  type TxType,
} from "@/lib/transactions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pocket Ledger — Expense Tracker" },
      { name: "description", content: "Track balances, monthly budgets, spending charts and searchable transactions with CSV export." },
      { property: "og:title", content: "Pocket Ledger — Expense Tracker" },
      { property: "og:description", content: "Track balances, monthly budgets, spending charts and searchable transactions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const KEY = "pocket-ledger-transactions";
const BUDGET_KEY = "pocket-ledger-monthly-budget";

type CategoryFilter = Category | "All";

function Index() {
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [ready, setReady] = useState(false);
  const [dark, setDark] = useState(false);
  const [monthlyBudget, setMonthlyBudget] = useState(0);
  const [budgetInput, setBudgetInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [clearOpen, setClearOpen] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      setTxs(Array.isArray(parsed) ? parsed : []);
    } catch {
      setTxs([]);
    }
    const savedBudget = Number(localStorage.getItem(BUDGET_KEY));
    if (savedBudget > 0) {
      setMonthlyBudget(savedBudget);
      setBudgetInput(String(savedBudget));
    }
    setDark(document.documentElement.classList.contains("dark"));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(txs));
  }, [txs, ready]);

  useEffect(() => {
    if (!ready) return;
    if (monthlyBudget > 0) localStorage.setItem(BUDGET_KEY, String(monthlyBudget));
    else localStorage.removeItem(BUDGET_KEY);
  }, [monthlyBudget, ready]);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("pocket-ledger-theme", dark ? "dark" : "light");
  }, [dark, ready]);

  const t = useMemo(() => totals(txs), [txs]);
  const summary = useMemo(() => dashboardSummary(txs), [txs]);
  const chart = useMemo(() => monthlyExpenses(txs), [txs]);
  const pie = useMemo(() => spendingByCategory(txs), [txs]);
  const budget = useMemo(() => budgetProgress(summary.monthSpent, monthlyBudget), [summary.monthSpent, monthlyBudget]);
  const filteredTransactions = useMemo(
    () => filterTransactions(txs, { search, category: categoryFilter, fromDate, toDate }).sort((a, b) => b.date.localeCompare(a.date)),
    [txs, search, categoryFilter, fromDate, toDate],
  );
  const filteredExpenses = useMemo(() => filteredTransactions.filter((tx) => tx.type === "expense"), [filteredTransactions]);
  const hasFilters = Boolean(search || categoryFilter !== "All" || fromDate || toDate);

  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("All");
    setFromDate("");
    setToDate("");
  };

  const loadSampleData = () => {
    setTxs((current) => [...createSampleExpenses(), ...current]);
    toast.success("15 sample expenses added");
  };

  const clearAllData = () => {
    setTxs([]);
    setMonthlyBudget(0);
    setBudgetInput("");
    clearFilters();
    setClearOpen(false);
    toast.success("All transactions and budget data cleared");
  };

  const exportCsv = () => {
    if (filteredExpenses.length === 0) return;
    const blob = new Blob([`\uFEFF${expensesToCsv(filteredExpenses)}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pocket-ledger-expenses-${dateKey(new Date())}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(`${filteredExpenses.length} filtered expenses exported`);
  };

  const saveBudget = (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(budgetInput);
    if (!(value > 0)) {
      toast.error("Enter a monthly budget above 0");
      return;
    }
    setMonthlyBudget(value);
    toast.success("Monthly budget saved");
  };

  const budgetBarColor = budget.tone === "limit" ? "bg-destructive" : budget.tone === "warning" ? "bg-cat-bills" : "bg-primary";

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <header className="mb-6 flex items-center justify-between gap-3 animate-rise">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-hero text-hero-foreground shadow-glow"><Sparkles className="size-5" /></div>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold sm:text-2xl">Pocket Ledger</h1>
              <p className="text-xs text-muted-foreground sm:text-sm">Your money, at a glance</p>
            </div>
          </div>
          <Button variant="outline" size="icon" className="shrink-0 rounded-full transition-transform hover:rotate-12" onClick={() => setDark((value) => !value)} aria-label="Toggle dark mode">
            {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>
        </header>

        <section aria-label="Spending summary" className="mb-5 grid gap-3 sm:grid-cols-3 sm:gap-5">
          <SummaryCard label="Spent this month" value={formatINR(summary.monthSpent)} note="Current month" icon={Wallet} delay="0ms" />
          <SummaryCard label="Spent today" value={formatINR(summary.todaySpent)} note="Today's expenses" icon={CalendarDays} delay="60ms" />
          <SummaryCard label="Transactions" value={String(summary.transactionCount)} note="Income and expenses" icon={Receipt} delay="120ms" />
        </section>

        <section className="relative mb-5 overflow-hidden rounded-3xl bg-hero p-6 text-hero-foreground shadow-glow animate-rise sm:p-8">
          <div className="absolute -right-10 -top-10 size-48 rounded-full bg-hero-foreground/10 blur-2xl" />
          <div className="absolute -bottom-16 left-1/3 size-56 rounded-full bg-hero-foreground/10 blur-3xl" />
          <p className="relative text-sm opacity-80">Total balance</p>
          <p className="relative mt-1 font-display text-4xl font-bold tracking-tight sm:text-5xl">{formatINR(t.balance)}</p>
          <p className="relative mt-3 text-sm opacity-80">{txs.length} transactions tracked</p>
        </section>

        <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-5">
          <StatCard label="Income" value={t.income} kind="income" />
          <StatCard label="Expenses" value={t.expense} kind="expense" />
        </div>

        <section className="mb-5 rounded-3xl border bg-card p-5 shadow-card animate-rise [animation-delay:120ms] sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-2xl bg-accent text-accent-foreground"><PiggyBank className="size-5" /></div>
              <div>
                <h2 className="text-lg font-semibold">Monthly budget</h2>
                <p className="text-sm text-muted-foreground">Keep this month's spending on track.</p>
              </div>
            </div>
            <form onSubmit={saveBudget} className="flex gap-2">
              <Label htmlFor="monthly-budget" className="sr-only">Monthly budget in rupees</Label>
              <Input id="monthly-budget" type="number" inputMode="decimal" min="0" step="any" value={budgetInput} onChange={(event) => setBudgetInput(event.target.value)} placeholder="Budget in ₹" className="min-w-0 flex-1 sm:w-40" />
              <Button type="submit" variant="outline" className="shrink-0 rounded-xl">Set budget</Button>
            </form>
          </div>
          {monthlyBudget > 0 ? (
            <div className="mt-5">
              <div className="mb-2 flex flex-wrap items-end justify-between gap-2 text-sm">
                <p><span className="font-semibold">{formatINR(summary.monthSpent)}</span> <span className="text-muted-foreground">spent of {formatINR(monthlyBudget)}</span></p>
                <p className={`font-semibold tabular-nums ${budget.tone === "limit" ? "text-destructive" : budget.tone === "warning" ? "text-cat-bills" : "text-primary"}`}>{Math.round(budget.percent)}%</p>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Monthly budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(budget.barPercent)}>
                <div className={`h-full rounded-full transition-all duration-700 ${budgetBarColor}`} style={{ width: `${budget.barPercent}%` }} />
              </div>
              {budget.exceeded ? (
                <div className="mt-3 flex items-start gap-2 rounded-2xl bg-expense-soft p-3 text-sm text-expense" role="alert">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                  <p>Budget exceeded by <strong>{formatINR(summary.monthSpent - monthlyBudget)}</strong>. Consider pausing non-essential spending.</p>
                </div>
              ) : budget.tone === "limit" ? (
                <p className="mt-3 text-sm font-medium text-destructive">You've reached your monthly budget.</p>
              ) : budget.tone === "warning" ? (
                <p className="mt-3 text-sm font-medium text-cat-bills">You're approaching your monthly budget. {formatINR(monthlyBudget - summary.monthSpent)} remains.</p>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">{formatINR(monthlyBudget - summary.monthSpent)} remaining this month.</p>
              )}
            </div>
          ) : (
            <p className="mt-4 rounded-2xl bg-muted p-3 text-sm text-muted-foreground">No budget set yet. Enter an amount above to see your spending progress.</p>
          )}
        </section>

        <GoalsSection />

        <div className="grid gap-5 lg:grid-cols-5">
          <div className="space-y-5 lg:col-span-3">
            <section className="rounded-3xl border bg-card p-5 shadow-card animate-rise [animation-delay:150ms]">
              <h2 className="mb-4 text-lg font-semibold">Monthly expenses</h2>
              {t.expense === 0 && <p className="-mt-2 mb-2 text-sm text-muted-foreground">Your spending will appear here once you add expenses.</p>}
              <div className="h-56 sm:h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} margin={{ left: -10, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                    <XAxis dataKey="month" stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value >= 1000 ? `${Math.round(value / 1000)}k` : value}`} />
                    <Tooltip formatter={(value: number) => formatINR(value)} cursor={{ fill: "var(--color-muted)" }} contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 12, color: "var(--color-popover-foreground)" }} />
                    <Bar dataKey="total" name="Spent" fill="var(--color-primary)" radius={[8, 8, 0, 0]} maxBarSize={44} animationDuration={900} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-3xl border bg-card p-5 shadow-card animate-rise [animation-delay:200ms]">
              <h2 className="mb-4 text-lg font-semibold">Spending by category</h2>
              {pie.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Add an expense to see where your money goes.</p> : (
                <div className="flex flex-col items-center gap-5 sm:flex-row">
                  <div className="relative h-52 w-52 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pie} dataKey="total" nameKey="category" innerRadius="58%" outerRadius="100%" paddingAngle={3} cornerRadius={6} stroke="none" animationDuration={900}>
                          {pie.map((item) => <Cell key={item.category} fill={`var(--cat-${item.category.toLowerCase()})`} />)}
                        </Pie>
                        <Tooltip formatter={(value: number) => formatINR(value)} contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 12 }} itemStyle={{ color: "var(--color-popover-foreground)" }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                      <div><p className="text-xs text-muted-foreground">Spent</p><p className="font-display font-bold">{formatINR(t.expense)}</p></div>
                    </div>
                  </div>
                  <ul className="w-full space-y-2">
                    {pie.map((item) => {
                      const c = CATEGORIES[item.category];
                      const Icon = c.icon;
                      return (
                        <li key={item.category} className="flex items-center gap-3 text-sm">
                          <span className={`grid size-8 place-items-center rounded-xl ${c.bg} ${c.color}`}><Icon className="size-4" /></span>
                          <span className="flex-1 font-medium">{item.category}</span>
                          <span className="text-muted-foreground tabular-nums">{Math.round((item.total / t.expense) * 100)}%</span>
                          <span className="w-20 text-right font-semibold tabular-nums">{formatINR(item.total)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </section>

            <section className="rounded-3xl border bg-card p-5 shadow-card animate-rise [animation-delay:250ms]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Transactions</h2>
                  <p className="text-sm text-muted-foreground">{filteredTransactions.length} of {txs.length} shown</p>
                </div>
                <Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={exportCsv} disabled={filteredExpenses.length === 0}>
                  <Download className="size-4" /> Export to CSV
                </Button>
              </div>

              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="transaction-search">Search transactions</Label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="transaction-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by title or category" className="pl-9" />
                  </div>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="category-filter">Category</Label>
                  <select id="category-filter" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as CategoryFilter)} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm outline-none transition-colors focus-visible:ring-1 focus-visible:ring-ring">
                    <option value="All">All categories</option>
                    {(Object.keys(CATEGORIES) as Category[]).map((category) => <option key={category} value={category}>{category}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="from-date">From date</Label>
                  <Input id="from-date" type="date" value={fromDate} max={toDate || undefined} onChange={(event) => setFromDate(event.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="to-date">To date</Label>
                  <Input id="to-date" type="date" value={toDate} min={fromDate || undefined} onChange={(event) => setToDate(event.target.value)} />
                </div>
              </div>

              <div className="mb-2 flex flex-wrap gap-2 border-b pb-4">
                <Button type="button" variant="ghost" size="sm" className="rounded-xl" onClick={clearFilters} disabled={!hasFilters}>
                  <FilterX className="size-4" /> Clear filters
                </Button>
                <Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={loadSampleData}>
                  <Database className="size-4" /> Load sample data
                </Button>
                <Button type="button" variant="ghost" size="sm" className="rounded-xl text-destructive hover:text-destructive" onClick={() => setClearOpen(true)} disabled={txs.length === 0 && monthlyBudget === 0}>
                  <Trash2 className="size-4" /> Clear all data
                </Button>
              </div>

              {filteredTransactions.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-10 text-center animate-rise">
                  <div className="grid size-16 place-items-center rounded-3xl bg-accent text-accent-foreground"><Inbox className="size-8" /></div>
                  <p className="font-display text-lg font-semibold">{txs.length === 0 ? "No transactions yet" : "No matching transactions"}</p>
                  <p className="max-w-xs text-sm text-muted-foreground">{txs.length === 0 ? "Add your first income or expense, or load sample data to explore your dashboard." : "Try a different search or date range, or clear your filters to see everything."}</p>
                  {txs.length > 0 && hasFilters && <Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={clearFilters}>Clear filters</Button>}
                </div>
              ) : (
                <ul className="divide-y">
                  {filteredTransactions.map((tx, index) => {
                    const c = CATEGORIES[tx.category];
                    const Icon = c.icon;
                    return (
                      <li key={tx.id} className="group flex items-center gap-3 py-3 animate-rise" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
                        <div className={`grid size-11 shrink-0 place-items-center rounded-2xl ${c.bg} ${c.color} transition-transform group-hover:scale-110`}><Icon className="size-5" /></div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{tx.title}</p>
                          <p className="text-xs text-muted-foreground">{tx.category} · {new Date(`${tx.date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
                        </div>
                        <p className={`shrink-0 text-sm font-semibold tabular-nums sm:text-base ${tx.type === "income" ? "text-income" : "text-expense"}`}>{tx.type === "income" ? "+" : "−"}{formatINR(tx.amount)}</p>
                        <button type="button" onClick={() => { setTxs((current) => current.filter((item) => item.id !== tx.id)); toast("Transaction removed"); }} className="rounded-lg p-1.5 text-muted-foreground opacity-60 transition hover:bg-muted hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100" aria-label={`Delete ${tx.title}`}>
                          <Trash2 className="size-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <div className="lg:col-span-2">
            <AddForm onAdd={(tx) => { setTxs((current) => [tx, ...current]); toast.success("Transaction added"); }} />
          </div>
        </div>
      </div>

      <Dialog open={clearOpen} onOpenChange={setClearOpen}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Clear all data?</DialogTitle>
            <DialogDescription>This permanently removes all transactions and your monthly budget from this device. Your dark mode choice will stay. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => setClearOpen(false)}>Cancel</Button>
            <Button type="button" variant="destructive" className="rounded-xl" onClick={clearAllData}>Yes, clear all data</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SummaryCard({ label, value, note, icon: Icon, delay }: { label: string; value: string; note: string; icon: LucideIcon; delay: string }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl border bg-card p-4 shadow-card animate-rise sm:p-5" style={{ animationDelay: delay }}>
      <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground"><Icon className="size-5" /></div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground sm:text-sm">{label}</p>
        <p className="truncate font-display text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
        <p className="text-xs text-muted-foreground">{note}</p>
      </div>
    </div>
  );
}

function StatCard({ label, value, kind }: { label: string; value: number; kind: "income" | "expense" }) {
  const inc = kind === "income";
  const Icon = inc ? ArrowUpRight : ArrowDownRight;
  return (
    <div className={`rounded-3xl border p-4 shadow-card transition-transform hover:-translate-y-1 animate-rise sm:p-6 ${inc ? "bg-income-soft [animation-delay:60ms]" : "bg-expense-soft [animation-delay:120ms]"}`}>
      <div className={`mb-3 grid size-9 place-items-center rounded-xl bg-card ${inc ? "text-income" : "text-expense"}`}><Icon className="size-5" /></div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`font-display text-xl font-bold tabular-nums sm:text-3xl ${inc ? "text-income" : "text-expense"}`}>{formatINR(value)}</p>
    </div>
  );
}

function AddForm({ onAdd }: { onAdd: (t: Transaction) => void }) {
  const [type, setType] = useState<TxType>("expense");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<Category>("Food");
  const [date, setDate] = useState(() => dateKey(new Date()));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const n = Number(amount);
    if (!title.trim() || !(n > 0)) {
      toast.error("Enter a title and an amount above 0");
      return;
    }
    onAdd({ id: crypto.randomUUID(), title: title.trim(), amount: n, type, category, date });
    setTitle("");
    setAmount("");
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border bg-card p-5 shadow-card animate-rise [animation-delay:200ms] lg:sticky lg:top-6">
      <h2 className="text-lg font-semibold">Add transaction</h2>
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
        {(["expense", "income"] as const).map((kind) => (
          <button type="button" key={kind} onClick={() => { setType(kind); setCategory(kind === "income" ? "Salary" : "Food"); }} className={`rounded-xl py-2 text-sm font-medium capitalize transition-all ${type === kind ? "bg-card shadow-card " + (kind === "income" ? "text-income" : "text-expense") : "text-muted-foreground"}`}>{kind}</button>
        ))}
      </div>
      <div className="space-y-1.5"><Label htmlFor="title">Title</Label><Input id="title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Lunch with team" maxLength={60} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5"><Label htmlFor="amount">Amount (₹)</Label><Input id="amount" type="number" inputMode="decimal" min="0" step="any" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" /></div>
        <div className="space-y-1.5"><Label htmlFor="date">Date</Label><Input id="date" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></div>
      </div>
      <div className="space-y-1.5">
        <Label>Category</Label>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(CATEGORIES) as Category[]).map((item) => {
            const { icon: Icon, color, bg } = CATEGORIES[item];
            const active = category === item;
            return (
              <button type="button" key={item} onClick={() => setCategory(item)} className={`flex flex-col items-center gap-1 rounded-2xl border p-2.5 text-xs font-medium transition-all hover:-translate-y-0.5 ${active ? "border-primary ring-2 ring-primary/30 bg-accent" : "bg-card"}`}>
                <span className={`grid size-8 place-items-center rounded-xl ${bg} ${color}`}><Icon className="size-4" /></span>{item}
              </button>
            );
          })}
        </div>
      </div>
      <Button type="submit" className="h-11 w-full rounded-xl bg-hero text-hero-foreground shadow-glow transition-transform hover:scale-[1.02] active:scale-95"><Plus className="size-4" /> Add {type}</Button>
    </form>
  );
}
