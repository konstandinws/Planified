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
  return (
    <kbd
      className={clsx(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-line bg-subtle px-1 font-mono text-[10px] font-medium text-muted",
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
}: {
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-subtle p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.hint}
          onClick={() => onChange(o.value)}
          className={clsx(
            "rounded-md px-3 py-1 text-[13px] font-medium transition",
            value === o.value ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
