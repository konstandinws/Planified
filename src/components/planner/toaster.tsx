"use client";

import { useUI } from "@/store/ui-store";

export function Toaster() {
  const toast = useUI((s) => s.toast);
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4">
      <div
        key={toast.id}
        role="status"
        className="animate-pop pointer-events-auto flex items-center gap-3 rounded-xl bg-fg py-2 pr-2 pl-4 text-[13px] text-bg shadow-pop"
      >
        <span className="truncate">{toast.message}</span>
        {toast.undo && (
          <button
            type="button"
            onClick={() => {
              toast.undo?.();
              useUI.getState().dismissToast();
            }}
            className="rounded-lg px-2.5 py-1 font-medium text-bg/80 transition hover:bg-bg/10 hover:text-bg"
          >
            Annuler
          </button>
        )}
      </div>
    </div>
  );
}
