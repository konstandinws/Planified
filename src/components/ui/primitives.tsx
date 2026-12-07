"use client";

import clsx from "clsx";
import {
  BookOpen,
  Brain,
  Briefcase,
  Check,
  Code,
  Coffee,
  Dumbbell,
  Heart,
  Music,
  PenLine,
  Phone,
  Target,
  Users,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import type { ColorKey, IconKey } from "@/lib/types";

export const ICONS: Record<IconKey, LucideIcon> = {
  dumbbell: Dumbbell,
  book: BookOpen,
  brain: Brain,
  check: Check,
  users: Users,
  utensils: Utensils,
  coffee: Coffee,
  briefcase: Briefcase,
  code: Code,
  heart: Heart,
  music: Music,
  target: Target,
  phone: Phone,
  pen: PenLine,
};

export const COLORS: ColorKey[] = [
  "indigo",
  "violet",
  "sky",
  "emerald",
  "amber",
  "orange",
  "rose",
  "slate",
];

export function EventIcon({ icon, className }: { icon?: IconKey; className?: string }) {
  if (!icon) return null;
  const Icon = ICONS[icon];
  return <Icon className={className} strokeWidth={2.2} aria-hidden />;
}

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  // A "hidden" passed in (e.g. "hidden sm:inline-flex") must not lose to the default display.
  const hidden = className?.split(/\s+/).includes("hidden");
  return (
    <kbd
      className={clsx(
        !hidden && "inline-flex",
        "h-5 min-w-5 items-center justify-center rounded-md border border-line bg-subtle px-1 font-mono text-[10px] font-medium text-muted",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

export function IconButton({
  label,
  onClick,
  children,
  className,
  active,
}: {
  label: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={clsx(
        "inline-flex size-8 items-center justify-center rounded-lg text-muted transition hover:bg-subtle hover:text-fg focus-visible:outline-2 focus-visible:outline-accent",
        active && "bg-subtle text-fg",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function ColorPicker({
  value,
  onChange,
}: {
  value: ColorKey;
  onChange: (c: ColorKey) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Couleur">
      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c}
          data-color={c}
          onClick={() => onChange(c)}
          className={clsx(
            "ev-dot size-6 rounded-full ring-offset-2 ring-offset-surface transition",
            value === c ? "ring-2 ring-[var(--ev)]" : "opacity-80 hover:opacity-100",
          )}
        />
      ))}
    </div>
  );
}

export function IconPicker({
  value,
  color,
  onChange,
}: {
  value?: IconKey;
  color: ColorKey;
  onChange: (i: IconKey) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1" data-color={color}>
      {(Object.keys(ICONS) as IconKey[]).map((key) => {
        const Icon = ICONS[key];
        const active = value === key;
        return (
          <button
            key={key}
            type="button"
            aria-label={key}
            aria-pressed={active}
            onClick={() => onChange(key)}
            className={clsx(
              "inline-flex size-8 items-center justify-center rounded-lg transition",
              active ? "ev-soft ev-text" : "text-muted hover:bg-subtle hover:text-fg",
            )}
          >
            <Icon className="size-4" strokeWidth={2.2} />
          </button>
        );
      })}
    </div>
  );
}

/** Centered dialog on desktop, bottom sheet on mobile. */
export function Modal({
  open,
  onClose,
  children,
  label,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-black/25 backdrop-blur-[2px] sm:items-center sm:p-6 dark:bg-black/50"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="animate-pop max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-line bg-surface shadow-pop sm:max-w-md sm:rounded-2xl"
      >
        {children}
      </div>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  stretch,
}: {
  value: T;
  options: { value: T; label: ReactNode; hint?: string }[];
  onChange: (v: T) => void;
  /** Fill the available width, options sharing it equally. */
  stretch?: boolean;
}) {
  return (
    <div className={clsx("rounded-lg border border-line bg-subtle p-0.5", stretch ? "flex" : "inline-flex")}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.hint}
          onClick={() => onChange(o.value)}
          className={clsx(
            "inline-flex items-center justify-center gap-1.5 rounded-md py-1 font-medium whitespace-nowrap transition",
            stretch ? "min-w-0 flex-1 px-1.5 text-[12.5px]" : "px-3 text-[13px]",
            value === o.value ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SidebarHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-1.5 flex h-6 items-center justify-between px-1">
      <h2 className="text-[11px] font-medium tracking-wide text-faint uppercase">{children}</h2>
      {action}
    </div>
  );
}

/** A list entry in a section's sidebar ("À faire", "Tous les projets"…). */
export function SidebarItem({
  icon: Icon,
  active,
  onClick,
  count,
  alert,
  children,
}: {
  icon: LucideIcon;
  active: boolean;
  onClick: () => void;
  count?: number;
  alert?: boolean;
  children: ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={clsx(
          "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition",
          active ? "bg-subtle font-medium text-fg" : "text-muted hover:bg-subtle/70 hover:text-fg",
        )}
      >
        <Icon className={clsx("size-4 shrink-0", active && "text-accent")} strokeWidth={2} />
        <span className="flex-1 truncate">{children}</span>
        {!!count && (
          <span
            className={clsx(
              "font-mono text-[11px] tabular-nums",
              alert ? "rounded-full bg-now/12 px-1.5 text-now" : "text-faint",
            )}
          >
            {count}
          </span>
        )}
      </button>
    </li>
  );
}

/** Small circular progress, colored by the closest data-color (falls back to the accent). */
export function ProgressRing({ value, size = 16 }: { value: number; size?: number }) {
  const stroke = 2.25;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-line" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))}
        className="transition-[stroke-dashoffset] duration-500"
        style={{ stroke: "var(--ev, var(--accent))" }}
      />
    </svg>
  );
}

/** Round checkbox, colored by the closest data-color. */
export function CheckCircle({
  checked,
  onToggle,
  label,
  className,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={clsx(
        "flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] transition",
        checked
          ? "border-transparent bg-[var(--ev,var(--accent))] text-white"
          : "border-faint hover:border-[var(--ev,var(--accent))] hover:bg-[color-mix(in_oklab,var(--ev,var(--accent))_12%,transparent)]",
        className,
      )}
    >
      {checked && (
        <svg viewBox="0 0 12 12" className="size-2.5" aria-hidden>
          <path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}
