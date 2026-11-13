import { describe, it, expect } from "vitest";
import { spendingByCategory, totals, monthlyExpenses, type Transaction } from "@/lib/transactions";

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
});
