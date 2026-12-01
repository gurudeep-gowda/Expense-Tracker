import { describe, it, expect } from "vitest";
import {
  budgetProgress,
  createSampleExpenses,
  dashboardSummary,
  expensesToCsv,
  filterTransactions,
  monthlyExpenses,
  spendingByCategory,
  totals,
  type Transaction,
} from "@/lib/transactions";

const tx = (p: Partial<Transaction>): Transaction => ({ id: "x", title: "t", amount: 0, type: "expense", category: "Food", date: "2026-11-02", ...p });

describe("transactions", () => {
  it("balance is income minus expenses", () => {
    expect(totals([tx({ amount: 1000, type: "income", category: "Salary" }), tx({ amount: 300 })])).toEqual({ income: 1000, expense: 300, balance: 700 });
  });
  it("monthly chart sums only expenses per month", () => {
    const m = monthlyExpenses([tx({ amount: 200 }), tx({ amount: 50, date: "2026-10-05" }), tx({ amount: 999, type: "income" })], 2, new Date(2026, 10, 13));
    expect(m.map((x) => x.total)).toEqual([50, 200]);
  });
  it("pie groups expenses by category, ignoring income", () => {
    expect(spendingByCategory([tx({ amount: 100 }), tx({ amount: 50 }), tx({ amount: 300, category: "Travel" }), tx({ amount: 9, type: "income", category: "Salary" })]))
      .toEqual([{ category: "Travel", total: 300 }, { category: "Food", total: 150 }]);
  });
  it("summary separates this month, today, and the all-time transaction count", () => {
    const now = new Date(2026, 11, 1);
    const summary = dashboardSummary([
      tx({ amount: 120, date: "2026-12-01" }),
      tx({ amount: 80, date: "2026-12-01" }),
      tx({ amount: 50, date: "2026-11-30" }),
      tx({ amount: 500, type: "income", category: "Salary", date: "2026-12-01" }),
    ], now);
    expect(summary).toEqual({ monthSpent: 200, todaySpent: 200, transactionCount: 4 });
  });
  it("budget is yellow at exactly 80 percent", () => {
    expect(budgetProgress(800, 1000)).toMatchObject({ tone: "warning", barPercent: 80, exceeded: false });
  });
  it("budget is red at exactly 100 percent without an exceeded warning", () => {
    expect(budgetProgress(1000, 1000)).toMatchObject({ tone: "limit", barPercent: 100, exceeded: false });
  });
  it("budget warns and caps its bar when spending exceeds the limit", () => {
    expect(budgetProgress(1200, 1000)).toMatchObject({ tone: "limit", barPercent: 100, percent: 120, exceeded: true });
  });
  it("filters by title and includes both date range boundaries", () => {
    const result = filterTransactions([
      tx({ id: "a", title: "Coffee shop", date: "2026-11-01" }),
      tx({ id: "b", title: "Coffee beans", date: "2026-11-30" }),
      tx({ id: "c", title: "Coffee outside", date: "2026-12-01" }),
      tx({ id: "d", title: "Train", category: "Travel", date: "2026-11-15" }),
    ], { search: "coffee", category: "All", fromDate: "2026-11-01", toDate: "2026-11-30" });
    expect(result.map((t) => t.id)).toEqual(["a", "b"]);
  });
  it("sample data contains exactly 15 expenses across categories and dates", () => {
    const samples = createSampleExpenses(new Date(2026, 11, 1));
    expect(samples).toHaveLength(15);
    expect(samples.every((t) => t.type === "expense")).toBe(true);
    expect(new Set(samples.map((t) => t.category)).size).toBe(5);
    expect(new Set(samples.map((t) => t.date)).size).toBe(15);
  });
  it("CSV exports only expenses and escapes titles", () => {
    const csv = expensesToCsv([
      tx({ title: 'Lunch, "team"', amount: 250, date: "2026-12-01" }),
      tx({ title: "Salary", amount: 5000, type: "income", category: "Salary" }),
    ]);
    expect(csv).toBe('"Title","Amount (INR)","Category","Date"\r\n"Lunch, ""team""","250","Food","2026-12-01"');
  });
});

import { addToGoal, goalProgress } from "@/lib/transactions";
describe("savings goals", () => {
  it("adding money increases only that goal's saved amount", () => {
    const goals = [{ id: "a", name: "Trip", target: 1000, saved: 100 }, { id: "b", name: "Phone", target: 500, saved: 0 }];
    expect(addToGoal(goals, "a", 250).map((g) => g.saved)).toEqual([350, 0]);
    expect(addToGoal(goals, "a", -5)).toBe(goals);
  });
  it("goal is reached at exactly its target and the bar caps at 100", () => {
    expect(goalProgress({ target: 1000, saved: 999 })).toMatchObject({ reached: false, remaining: 1 });
    expect(goalProgress({ target: 1000, saved: 1000 })).toMatchObject({ reached: true, percent: 100 });
    expect(goalProgress({ target: 1000, saved: 1500 })).toMatchObject({ reached: true, barPercent: 100, remaining: 0 });
  });
});
