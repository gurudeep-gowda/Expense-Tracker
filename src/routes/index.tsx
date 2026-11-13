import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Cell, Pie, PieChart, Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Inbox, ArrowDownRight, ArrowUpRight, Moon, Sun, Plus, Trash2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CATEGORIES, formatINR, monthlyExpenses, spendingByCategory, totals, type Category, type Transaction, type TxType } from "@/lib/transactions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pocket Ledger — Expense Tracker" },
      { name: "description", content: "See your balance, log income and expenses, and track monthly spending by category." },
      { property: "og:title", content: "Pocket Ledger — Expense Tracker" },
      { property: "og:description", content: "See your balance, log income and expenses, and track monthly spending." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const KEY = "pocket-ledger-transactions";

function Index() {
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [ready, setReady] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    setTxs(raw ? JSON.parse(raw) : []);
    setDark(document.documentElement.classList.contains("dark"));
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(txs)); }, [txs, ready]);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    if (ready) localStorage.setItem("pocket-ledger-theme", dark ? "dark" : "light");
  }, [dark, ready]);

  const t = useMemo(() => totals(txs), [txs]);
  const chart = useMemo(() => monthlyExpenses(txs), [txs]);
  const pie = useMemo(() => spendingByCategory(txs), [txs]);
  const recent = useMemo(() => [...txs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8), [txs]);

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <header className="mb-6 flex items-center justify-between animate-rise">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-hero text-hero-foreground shadow-glow"><Sparkles className="size-5" /></div>
            <div>
              <h1 className="text-xl font-bold sm:text-2xl">Pocket Ledger</h1>
              <p className="text-xs text-muted-foreground sm:text-sm">Your money, at a glance</p>
            </div>
          </div>
          <Button variant="outline" size="icon" className="rounded-full transition-transform hover:rotate-12" onClick={() => setDark((d) => !d)} aria-label="Toggle dark mode">
            {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>
        </header>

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

        <div className="grid gap-5 lg:grid-cols-5">
          <div className="space-y-5 lg:col-span-3">
            <section className="rounded-3xl border bg-card p-5 shadow-card animate-rise [animation-delay:150ms]">
              <h2 className="mb-4 text-lg font-semibold">Monthly expenses</h2>
              {t.expense === 0 && <p className="-mt-2 mb-2 text-sm text-muted-foreground">Your spending will appear here once you add expenses.</p>}
              <div className="h-56 sm:h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chart} margin={{ left: -10, right: 8, top: 8 }}>
                    <defs>
                      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                    <XAxis dataKey="month" stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} />
                    <Tooltip formatter={(v: number) => formatINR(v)} contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 12, color: "var(--color-popover-foreground)" }} />
                    <Area type="monotone" dataKey="total" name="Spent" stroke="var(--color-primary)" strokeWidth={3} fill="url(#g)" animationDuration={900} />
                  </AreaChart>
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
                          {pie.map((p) => <Cell key={p.category} fill={`var(--color-cat-${p.category.toLowerCase()})`} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => formatINR(v)} contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 12 }} itemStyle={{ color: "var(--color-popover-foreground)" }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                      <div><p className="text-xs text-muted-foreground">Spent</p><p className="font-display font-bold">{formatINR(t.expense)}</p></div>
                    </div>
                  </div>
                  <ul className="w-full space-y-2">
                    {pie.map((p) => {
                      const c = CATEGORIES[p.category];
                      const Icon = c.icon;
                      return (
                        <li key={p.category} className="flex items-center gap-3 text-sm">
                          <span className={`grid size-8 place-items-center rounded-xl ${c.bg} ${c.color}`}><Icon className="size-4" /></span>
                          <span className="flex-1 font-medium">{p.category}</span>
                          <span className="text-muted-foreground tabular-nums">{Math.round((p.total / t.expense) * 100)}%</span>
                          <span className="w-20 text-right font-semibold tabular-nums">{formatINR(p.total)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </section>

            <section className="rounded-3xl border bg-card p-5 shadow-card animate-rise [animation-delay:250ms]">
              <h2 className="mb-3 text-lg font-semibold">Recent transactions</h2>
              {recent.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-10 text-center animate-rise">
                  <div className="grid size-16 place-items-center rounded-3xl bg-accent text-accent-foreground"><Inbox className="size-8" /></div>
                  <p className="font-display text-lg font-semibold">No transactions yet</p>
                  <p className="max-w-xs text-sm text-muted-foreground">Add your first income or expense using the form to start tracking your money.</p>
                </div>
              ) : (
                <ul className="divide-y">
                  {recent.map((tx, i) => {
                    const c = CATEGORIES[tx.category];
                    const Icon = c.icon;
                    return (
                      <li key={tx.id} className="group flex items-center gap-3 py-3 animate-rise" style={{ animationDelay: `${i * 40}ms` }}>
                        <div className={`grid size-11 shrink-0 place-items-center rounded-2xl ${c.bg} ${c.color} transition-transform group-hover:scale-110`}><Icon className="size-5" /></div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{tx.title}</p>
                          <p className="text-xs text-muted-foreground">{tx.category} · {new Date(tx.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
                        </div>
                        <p className={`font-semibold tabular-nums ${tx.type === "income" ? "text-income" : "text-expense"}`}>{tx.type === "income" ? "+" : "−"}{formatINR(tx.amount)}</p>
                        <button onClick={() => { setTxs((p) => p.filter((x) => x.id !== tx.id)); toast("Transaction removed"); }} className="rounded-lg p-1.5 text-muted-foreground opacity-60 transition hover:bg-muted hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100" aria-label="Delete">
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
            <AddForm onAdd={(tx) => { setTxs((p) => [tx, ...p]); toast.success("Transaction added"); }} />
          </div>
        </div>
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
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(amount);
    if (!title.trim() || !(n > 0)) { toast.error("Enter a title and an amount above 0"); return; }
    onAdd({ id: crypto.randomUUID(), title: title.trim(), amount: n, type, category, date });
    setTitle(""); setAmount("");
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border bg-card p-5 shadow-card animate-rise [animation-delay:200ms] lg:sticky lg:top-6">
      <h2 className="text-lg font-semibold">Add transaction</h2>
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
        {(["expense", "income"] as const).map((k) => (
          <button type="button" key={k} onClick={() => { setType(k); setCategory(k === "income" ? "Salary" : "Food"); }}
            className={`rounded-xl py-2 text-sm font-medium capitalize transition-all ${type === k ? "bg-card shadow-card " + (k === "income" ? "text-income" : "text-expense") : "text-muted-foreground"}`}>{k}</button>
        ))}
      </div>
      <div className="space-y-1.5"><Label htmlFor="title">Title</Label><Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Lunch with team" maxLength={60} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5"><Label htmlFor="amount">Amount (₹)</Label><Input id="amount" type="number" inputMode="decimal" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" /></div>
        <div className="space-y-1.5"><Label htmlFor="date">Date</Label><Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      </div>
      <div className="space-y-1.5">
        <Label>Category</Label>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(CATEGORIES) as Category[]).map((c) => {
            const { icon: Icon, color, bg } = CATEGORIES[c];
            const active = category === c;
            return (
              <button type="button" key={c} onClick={() => setCategory(c)}
                className={`flex flex-col items-center gap-1 rounded-2xl border p-2.5 text-xs font-medium transition-all hover:-translate-y-0.5 ${active ? "border-primary ring-2 ring-primary/30 bg-accent" : "bg-card"}`}>
                <span className={`grid size-8 place-items-center rounded-xl ${bg} ${color}`}><Icon className="size-4" /></span>{c}
              </button>
            );
          })}
        </div>
      </div>
      <Button type="submit" className="h-11 w-full rounded-xl bg-hero text-hero-foreground shadow-glow transition-transform hover:scale-[1.02] active:scale-95"><Plus className="size-4" /> Add {type}</Button>
    </form>
  );
}

