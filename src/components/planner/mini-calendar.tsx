"use client";

import clsx from "clsx";
import { addDays, addMonths, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { IconButton } from "@/components/ui/primitives";
import { formatMonthYear, fromDateKey, toDateKey } from "@/lib/time";
import type { DateKey } from "@/lib/types";
import { usePlanner } from "@/store/planner-store";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

/** Remount with `key` = selected month to re-center on the selection. */
export function MiniCalendar({
  selected,
  today,
  onSelect,
}: {
  selected: DateKey;
  today: DateKey;
  onSelect: (d: DateKey) => void;
}) {
  const [month, setMonth] = useState(() => startOfMonth(fromDateKey(selected)));
  const events = usePlanner((s) => s.events);

  const counts = useMemo(() => {
    const map = new Map<DateKey, number>();
    for (const e of events) map.set(e.date, (map.get(e.date) ?? 0) + 1);
    return map;
  }, [events]);

  const days = useMemo(() => {
    const first = startOfWeek(month, { weekStartsOn: 1 });
    return Array.from({ length: 42 }, (_, i) => addDays(first, i));
  }, [month]);

  return (
    <div className="select-none">
      <div className="mb-2 flex items-center justify-between pl-1">
        <span className="text-[13px] font-semibold">{formatMonthYear(month)}</span>
        <div className="flex">
          <IconButton label="Mois précédent" onClick={() => setMonth((m) => addMonths(m, -1))} className="size-7">
            <ChevronLeft className="size-4" />
          </IconButton>
          <IconButton label="Mois suivant" onClick={() => setMonth((m) => addMonths(m, 1))} className="size-7">
            <ChevronRight className="size-4" />
          </IconButton>
        </div>
      </div>

      <div className="grid grid-cols-7 text-center">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="pb-1 text-[10.5px] font-medium text-faint">
            {d}
          </span>
        ))}
        {days.map((day) => {
          const key = toDateKey(day);
          const isSelected = key === selected;
          const isToday = key === today;
          const count = counts.get(key) ?? 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              className={clsx(
                "relative mx-auto flex size-8 items-center justify-center rounded-full text-[12px] tabular-nums transition",
                isSelected
                  ? "bg-fg font-semibold text-bg"
                  : isToday
                    ? "font-semibold text-accent hover:bg-subtle"
                    : isSameMonth(day, month)
                      ? "text-fg hover:bg-subtle"
                      : "text-faint/70 hover:bg-subtle",
              )}
            >
              {day.getDate()}
              {count > 0 && (
                <span
                  className={clsx(
                    "absolute bottom-1 size-1 rounded-full",
                    isSelected ? "bg-bg/70" : "bg-accent/70",
                  )}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
