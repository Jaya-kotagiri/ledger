"use client";

import { useCallback, useEffect, useState } from "react";
import DashboardCards from "@/components/DashboardCards";
import ExpensePieChart from "@/components/ExpensePieChart";
import Timeline from "@/components/Timeline";
import CalendarView from "@/components/CalendarView";
import FilterBar, { Filters } from "@/components/FilterBar";
import {
  Transaction,
  DashboardStats,
  CategoryBreakdown,
  Category,
} from "@/lib/types";

const DEFAULT_FILTERS: Filters = {
  category: "",
  bank: "",
  type: "",
  from: "",
  to: "",
  search: "",
};

type Tab = "timeline" | "calendar" | "chart";

export default function DashboardPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("timeline");

  // Calendar day modal
  const [dayTransactions, setDayTransactions] = useState<Transaction[] | null>(
    null
  );
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const fetchTransactions = useCallback(async (f: Filters) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (f.category) params.set("category", f.category);
    if (f.bank) params.set("bank", f.bank);
    if (f.type) params.set("type", f.type);
    if (f.from) params.set("from", f.from);
    if (f.to) params.set("to", f.to);
    if (f.search) params.set("search", f.search);

    const res = await fetch(`/api/transactions?${params}`);
    const data = await res.json();
    setTransactions(data.transactions ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchTransactions(filters);
  }, [filters, fetchTransactions]);

  // Compute stats
  const stats: DashboardStats = (() => {
    // Use all (unfiltered) transactions for balance; filtered for income/expenses
    const income = transactions
      .filter((t) => t.type === "Credit" && t.category === "Income")
      .reduce((s, t) => s + t.amount, 0);

    const expenses = transactions
      .filter((t) => t.type === "Debit")
      .reduce((s, t) => s + t.amount, 0);

    // Latest balance per bank
    const latestBalance: Record<string, number> = {};
    for (const t of transactions) {
      if (!latestBalance[t.bank]) latestBalance[t.bank] = t.balance;
    }
    const currentBalance = Object.values(latestBalance).reduce(
      (s, b) => s + b,
      0
    );

    return { currentBalance, income, expenses, savings: income - expenses };
  })();

  // Category breakdown
  const categoryBreakdown: CategoryBreakdown[] = (() => {
    const map: Record<string, { amount: number; count: number }> = {};
    for (const t of transactions) {
      if (t.type !== "Debit") continue;
      if (!map[t.category]) map[t.category] = { amount: 0, count: 0 };
      map[t.category].amount += t.amount;
      map[t.category].count++;
    }
    return Object.entries(map).map(([category, v]) => ({
      category: category as Category,
      ...v,
    }));
  })();

  const handleDayClick = (date: string) => {
    setSelectedDay(date);
    setDayTransactions(transactions.filter((t) => t.date === date));
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: "timeline", label: "Timeline" },
    { id: "calendar", label: "Calendar" },
    { id: "chart", label: "Breakdown" },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      {/* Stats */}
      <DashboardCards stats={stats} />

      {/* Filters */}
      <section>
        <FilterBar filters={filters} onChange={setFilters} />
      </section>

      {/* Tabs */}
      <div>
        <div className="flex gap-1 border-b border-border mb-6">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
                activeTab === t.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-12 text-muted-foreground animate-pulse">
            Loading…
          </div>
        ) : (
          <>
            {activeTab === "timeline" && (
              <Timeline transactions={transactions} />
            )}
            {activeTab === "calendar" && (
              <CalendarView
                transactions={transactions}
                onDayClick={handleDayClick}
              />
            )}
            {activeTab === "chart" && (
              <ExpensePieChart data={categoryBreakdown} />
            )}
          </>
        )}
      </div>

      {/* Day modal */}
      {selectedDay && dayTransactions && (
        <DayModal
          date={selectedDay}
          transactions={dayTransactions}
          onClose={() => {
            setSelectedDay(null);
            setDayTransactions(null);
          }}
        />
      )}
    </div>
  );
}

function DayModal({
  date,
  transactions,
  onClose,
}: {
  date: string;
  transactions: Transaction[];
  onClose: () => void;
}) {
  const { formatDate, formatCurrency } = {
    formatDate: (d: string) =>
      new Date(d).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    formatCurrency: (n: number) =>
      new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(n),
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-card border border-border rounded-2xl w-full max-w-md max-h-[80vh] overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-lg">{formatDate(date)}</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            ✕
          </button>
        </div>
        <div className="space-y-2">
          {transactions.map((t) => (
            <div
              key={t.id}
              className="flex justify-between items-start border-b border-border pb-2"
            >
              <div>
                <p className="text-sm font-medium">{t.description}</p>
                <p className="text-xs text-muted-foreground">{t.category}</p>
              </div>
              <p
                className={`text-sm font-bold ${
                  t.type === "Credit"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {t.type === "Credit" ? "+" : "-"}
                {formatCurrency(t.amount)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
