"use client";

import { formatCurrency } from "@/lib/utils";
import { DashboardStats } from "@/lib/types";

interface Props {
  stats: DashboardStats;
}

export default function DashboardCards({ stats }: Props) {
  const cards = [
    {
      label: "Current Balance",
      value: stats.currentBalance,
      color: "text-foreground",
      bg: "bg-card",
      icon: "🏦",
    },
    {
      label: "Income",
      value: stats.income,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-950/30",
      icon: "↑",
    },
    {
      label: "Expenses",
      value: stats.expenses,
      color: "text-red-600 dark:text-red-400",
      bg: "bg-red-50 dark:bg-red-950/30",
      icon: "↓",
    },
    {
      label: "Savings",
      value: stats.savings,
      color:
        stats.savings >= 0
          ? "text-blue-600 dark:text-blue-400"
          : "text-orange-600 dark:text-orange-400",
      bg:
        stats.savings >= 0
          ? "bg-blue-50 dark:bg-blue-950/30"
          : "bg-orange-50 dark:bg-orange-950/30",
      icon: "◎",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`${card.bg} rounded-xl p-5 border border-border`}
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">{card.icon}</span>
            <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
              {card.label}
            </span>
          </div>
          <p className={`text-2xl font-bold ${card.color}`}>
            {formatCurrency(card.value)}
          </p>
        </div>
      ))}
    </div>
  );
}
