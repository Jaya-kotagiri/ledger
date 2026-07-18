"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import { Transaction } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

interface Props {
  transactions: Transaction[];
  onDayClick: (date: string) => void;
}

export default function CalendarView({ transactions, onDayClick }: Props) {
  // Group by date, flag if any Miscellaneous
  const dayMap = transactions.reduce<
    Record<string, { hasMisc: boolean; count: number; total: number }>
  >((acc, t) => {
    if (!acc[t.date]) acc[t.date] = { hasMisc: false, count: 0, total: 0 };
    if (t.category === "Miscellaneous") acc[t.date].hasMisc = true;
    acc[t.date].count++;
    if (t.type === "Debit") acc[t.date].total -= t.amount;
    else acc[t.date].total += t.amount;
    return acc;
  }, {});

  // Build FullCalendar events
  const events = Object.entries(dayMap).map(([date, info]) => ({
    start: date,
    allDay: true,
    extendedProps: { ...info, date },
  }));

  return (
    <div className="fc-ledger">
      <FullCalendar
        plugins={[dayGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        events={events}
        dateClick={(info) => onDayClick(info.dateStr)}
        eventContent={(arg) => {
          const { hasMisc, count } = arg.event.extendedProps as {
            hasMisc: boolean;
            count: number;
          };
          return (
            <div className="flex items-center gap-1 px-1">
              <span>{hasMisc ? "🟡" : "🟢"}</span>
              <span className="text-[10px] text-muted-foreground">
                {count} txn{count !== 1 ? "s" : ""}
              </span>
            </div>
          );
        }}
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "",
        }}
        height="auto"
      />
    </div>
  );
}
