import { useEffect, useState } from "react";
import { PartyPopper, Plus, Target, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addToGoal, formatINR, goalProgress, type SavingsGoal } from "@/lib/transactions";

const GOALS_KEY = "pocket-ledger-goals";

export function GoalsSection() {
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");

  useEffect(() => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(GOALS_KEY) ?? "[]");
      setGoals(Array.isArray(parsed) ? parsed : []);
    } catch { setGoals([]); }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(GOALS_KEY, JSON.stringify(goals)); }, [goals, ready]);

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(target);
    if (!name.trim() || !(amount > 0)) { toast.error("Enter a goal name and a target above ₹0"); return; }
    setGoals((g) => [...g, { id: crypto.randomUUID(), name: name.trim(), target: amount, saved: 0 }]);
    setName(""); setTarget("");
    toast.success("Goal created");
  };

  const contribute = (goal: SavingsGoal, amount: number) => {
    if (!(amount > 0)) { toast.error("Enter an amount above ₹0"); return false; }
    setGoals((g) => addToGoal(g, goal.id, amount));
    if (!goalProgress(goal).reached && goal.saved + amount >= goal.target) toast.success(`🎉 You reached your "${goal.name}" goal!`);
    return true;
  };

  return (
    <section className="mb-5 rounded-3xl border bg-card p-5 shadow-card animate-rise [animation-delay:140ms] sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground"><Target className="size-5" /></div>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Goals</h2>
          <p className="text-sm text-muted-foreground">Save toward the things that matter.</p>
        </div>
      </div>
      <form onSubmit={create} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_auto]">
        <Label htmlFor="goal-name" className="sr-only">Goal name</Label>
        <Input id="goal-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Goal name, e.g. New laptop" maxLength={60} />
        <Label htmlFor="goal-target" className="sr-only">Target amount in rupees</Label>
        <Input id="goal-target" type="number" inputMode="decimal" min="0" step="any" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Target in ₹" />
        <Button type="submit" className="rounded-xl"><Plus className="size-4" /> Create goal</Button>
      </form>
      {goals.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-muted p-3 text-sm text-muted-foreground">No goals yet. Create one above and start saving toward it.</p>
      ) : (
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {goals.map((g) => <GoalCard key={g.id} goal={g} onAdd={(a) => contribute(g, a)} onDelete={() => setGoals((all) => all.filter((x) => x.id !== g.id))} />)}
        </ul>
      )}
    </section>
  );
}

function GoalCard({ goal, onAdd, onDelete }: { goal: SavingsGoal; onAdd: (amount: number) => boolean; onDelete: () => void }) {
  const [amount, setAmount] = useState("");
  const p = goalProgress(goal);
  return (
    <li className={`rounded-2xl border p-4 transition-colors ${p.reached ? "bg-income-soft" : "bg-background"}`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold">{goal.name}</p>
          <p className="text-sm text-muted-foreground tabular-nums">{formatINR(goal.saved)} of {formatINR(goal.target)}</p>
        </div>
        <div className="flex items-center gap-1">
          <span className={`font-semibold tabular-nums ${p.reached ? "text-income" : "text-primary"}`}>{Math.round(p.percent)}%</span>
          <Button variant="ghost" size="icon" className="size-8 shrink-0" aria-label={`Delete goal ${goal.name}`} onClick={onDelete}><Trash2 className="size-4" /></Button>
        </div>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`${goal.name} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.barPercent)}>
        <div className={`h-full rounded-full transition-all duration-700 ${p.reached ? "bg-income" : "bg-primary"}`} style={{ width: `${p.barPercent}%` }} />
      </div>
      {p.reached ? (
        <p className="mt-3 flex items-center gap-2 text-sm font-medium text-income animate-rise"><PartyPopper className="size-4 shrink-0" /> Congratulations! You reached this goal.</p>
      ) : (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (onAdd(Number(amount))) setAmount(""); }}>
          <Label htmlFor={`add-${goal.id}`} className="sr-only">Amount to add to {goal.name}</Label>
          <Input id={`add-${goal.id}`} type="number" inputMode="decimal" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`${formatINR(p.remaining)} to go`} className="min-w-0 flex-1" />
          <Button type="submit" variant="outline" className="shrink-0 rounded-xl">Add money</Button>
        </form>
      )}
    </li>
  );
}
