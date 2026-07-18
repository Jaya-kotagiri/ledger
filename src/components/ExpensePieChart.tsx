"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { CategoryBreakdown } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

const COLORS = [
  "#6366f1", // indigo
  "#f43f5e", // rose
  "#f97316", // orange
  "#eab308", // yellow
  "#22c55e", // green
  "#06b6d4", // cyan
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#14b8a6", // teal
  "#f59e0b", // amber
  "#3b82f6", // blue
  "#84cc16", // lime
];

interface Props {
  data: CategoryBreakdown[];
}

export default function ExpensePieChart({ data }: Props) {
  // Exclude Income from expense breakdown
  const chartData = data
    .filter((d) => d.category !== "Income" && d.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No expense data
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={320}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          outerRadius={110}
          dataKey="amount"
          nameKey="category"
          label={({ category, percent }) =>
            `${category} ${(percent * 100).toFixed(0)}%`
          }
          labelLine={false}
        >
          {chartData.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: number) => formatCurrency(value)}
          labelFormatter={(label) => label}
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
