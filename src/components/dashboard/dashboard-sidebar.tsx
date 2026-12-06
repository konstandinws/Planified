"use client";

import { useRouter } from "next/navigation";
import { MiniCalendar } from "@/components/planner/mini-calendar";
import { CALENDAR_HREF } from "@/components/shell/nav";
import { useClock } from "@/hooks/use-clock";
import { fromDateKey } from "@/lib/time";
import { useUI } from "@/store/ui-store";

/** Home section of the sidebar: a month to jump straight to any day in the calendar. */
export function DashboardSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { today } = useClock();
  const selectedDate = useUI((s) => s.selectedDate) ?? today;
  const router = useRouter();
  const selected = fromDateKey(selectedDate);

  return (
    <div className="px-1 pt-1">
      <MiniCalendar
        key={`${selected.getFullYear()}-${selected.getMonth()}`}
        selected={selectedDate}
        today={today}
        onSelect={(d) => {
          useUI.getState().setSelectedDate(d);
          onNavigate?.();
          router.push(CALENDAR_HREF);
        }}
      />
      <p className="mt-3 px-1 text-[11.5px] leading-relaxed text-faint">
        Choisis un jour pour l&apos;ouvrir dans le calendrier.
      </p>
    </div>
  );
}
