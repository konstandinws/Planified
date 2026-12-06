"use client";

import { useUI } from "@/store/ui-store";

export function Toaster() {
  const toast = useUI((s) => s.toast);
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4 lg:bottom-5">
      <div
        key={toast.id}
        role="status"
        className="animate-pop pointer-events-auto flex max-w-full items-center gap-3 rounded-xl bg-fg py-2 pr-2 pl-4 text-[13px] text-bg shadow-pop"
      >
        <span className="truncate">{toast.message}</span>
        {toast.action && (
          <button
            type="button"
            onClick={() => {
              toast.action?.run();
              useUI.getState().dismissToast();
            }}
            className="shrink-0 rounded-lg px-2.5 py-1 font-medium text-bg/80 transition hover:bg-bg/10 hover:text-bg"
          >
            {toast.action.label}
          </button>
        )}
      </div>
    </div>
  );
}
