"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";

type Toast = { id: number; message: string; type: "success" | "error" };
type ToastContextValue = {
  toast: (message: string, type?: Toast["type"]) => void;
};
const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const toast = useCallback(
    (message: string, type: Toast["type"] = "success") => {
      const id = Date.now() + Math.random();
      setItems((current) => [...current, { id, message, type }]);
      window.setTimeout(
        () => setItems((current) => current.filter((item) => item.id !== id)),
        4000,
      );
    },
    [],
  );
  const value = useMemo(() => ({ toast }), [toast]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex flex-col items-end gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-96"
        aria-live="polite"
        aria-atomic="true"
      >
        {items.map((item) => {
          const Icon = item.type === "success" ? CheckCircle2 : CircleAlert;
          return (
            <div
              key={item.id}
              className="pointer-events-auto flex min-h-12 w-full items-center gap-3 rounded-xl border bg-white p-3 shadow-lg"
              role={item.type === "error" ? "alert" : "status"}
            >
              <Icon
                className={`size-5 shrink-0 ${item.type === "success" ? "text-emerald-600" : "text-red-600"}`}
              />
              <span className="min-w-0 flex-1 text-sm">{item.message}</span>
              <button
                type="button"
                className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-gray-100"
                onClick={() =>
                  setItems((current) =>
                    current.filter(({ id }) => id !== item.id),
                  )
                }
              >
                <X className="size-4" />
                <span className="sr-only">通知を閉じる</span>
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within ToastProvider");
  return context.toast;
}
