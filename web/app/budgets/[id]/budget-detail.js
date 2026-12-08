"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clientFetch } from "../../components/clientFetch";

const currency = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});
const monthFormat = new Intl.DateTimeFormat("en-CA", {
  month: "long",
  year: "numeric",
});

function formatMonth(month) {
  return monthFormat.format(new Date(`${month}-01T00:00:00`));
}

export default function BudgetDetail({ id }) {
  const router = useRouter();
  const [records, setRecords] = useState({ loading: true, budget: null, remittances: [], error: "" });

  useEffect(() => {
    let active = true;
    async function loadRecords() {
      try {
        const [budgetResponse, remittanceResponse] = await Promise.all([
          clientFetch(`/api/budgets/${id}`, { cache: "no-store" }, router),
          clientFetch("/api/remittances", { cache: "no-store" }, router),
        ]);
        if (budgetResponse.status === 404) {
          if (active) setRecords({ loading: false, budget: null, remittances: [], error: "" });
          return;
        }
        if (!budgetResponse.ok || !remittanceResponse.ok) throw new Error("Could not load budget details.");
        const budgetData = await budgetResponse.json();
        const remittances = await remittanceResponse.json();
        const monthNumber = new Date(`${budgetData.month} 1, ${budgetData.year}`).getMonth() + 1;
        if (!monthNumber || !Array.isArray(remittances)) throw new Error("Invalid budget details.");
        const budget = {
          ...budgetData,
          amount: budgetData.monthlyLimit,
          month: `${budgetData.year}-${String(monthNumber).padStart(2, "0")}`,
        };
        if (active) setRecords({ loading: false, budget, remittances, error: "" });
      } catch (error) {
        if (active) setRecords({ loading: false, budget: null, remittances: [], error: error.message });
      }
    }
    loadRecords();
    return () => { active = false; };
  }, [id, router]);

  const budget = records.budget;
  const monthlyRemittances = budget
    ? records.remittances.filter((item) => item.date?.startsWith(budget.month))
    : [];
  const spent = monthlyRemittances.reduce((total, item) => {
    const amount = Number(item.amount);
    return Number.isFinite(amount) ? total + amount : total;
  }, 0);

  if (records.loading) {
    return (
      <main className="page-shell" aria-busy="true">
        <p className="visually-hidden" role="status">Loading budget details…</p>
        <div className="budget-panel">
          <span className="loading-skeleton loading-label" />
          <span className="loading-skeleton loading-value" />
        </div>
      </main>
    );
  }

  if (records.error) {
    return (
      <main className="page-shell">
        <p className="notice" role="alert">{records.error}</p>
        <Link className="button" href="/budgets">Back to budgets</Link>
      </main>
    );
  }

  if (!budget) {
    return (
      <main className="page-shell">
        <header className="page-header">
          <div>
            <p className="eyebrow">PERSONAL FINANCE</p>
            <h1>Budget not found</h1>
            <p className="subtitle">This budget may have been deleted or is not available to you.</p>
          </div>
          <Link className="button" href="/budgets">Back to budgets</Link>
        </header>
      </main>
    );
  }

  const remaining = budget.amount - spent;
  const percent = budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0;

  return (
    <main className="page-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">PERSONAL FINANCE</p>
          <h1>{formatMonth(budget.month)} budget</h1>
          <p className="subtitle">Budget and remittance details for this month.</p>
        </div>
        <Link className="button" href="/budgets">Back to budgets</Link>
      </header>

      <section className="summary-grid" aria-label={`${formatMonth(budget.month)} budget summary`}>
        <article className="summary-card">
          <span>Budget</span>
          <strong>{currency.format(budget.amount)}</strong>
        </article>
        <article className="summary-card">
          <span>Remittances</span>
          <strong>{currency.format(spent)}</strong>
          <small>{monthlyRemittances.length} {monthlyRemittances.length === 1 ? "remittance" : "remittances"}</small>
        </article>
        <article className={`summary-card${remaining < 0 ? " summary-warning" : ""}`}>
          <span>{remaining < 0 ? "Over budget by" : "Remaining"}</span>
          <strong>{currency.format(Math.abs(remaining))}</strong>
          <small>{percent}% of budget used</small>
        </article>
      </section>

      <section className="budget-panel" aria-labelledby="budget-details-heading">
        <div className="panel-heading">
          <div>
            <h2 id="budget-details-heading">Budget details</h2>
            <p>{formatMonth(budget.month)} spending progress</p>
          </div>
        </div>
        <div
          className={`progress-track${percent >= 100 ? " progress-danger" : percent >= 75 ? " progress-caution" : ""}`}
          role="progressbar"
          aria-label={`${formatMonth(budget.month)} budget used`}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={Math.min(Math.max(percent, 0), 100)}
        >
          <span style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }} />
        </div>
        <p className="progress-label">{percent}% used</p>
        <p className="page-note">Budgets and remittances are stored on the server.</p>
      </section>
    </main>
  );
}
