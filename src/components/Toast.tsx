import React, { useCallback, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { ToastContext, type ToastTone } from "./toastContext";

type Item = { id: number; text: string; tone: ToastTone };

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const next = useRef(1);

  const show = useCallback((text: string, tone: ToastTone = "success") => {
    const id = next.current++;
    setItems((xs) => [...xs, { id, text, tone }]);
    window.setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 3500);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
        {items.map((i) => (
          <div
            key={i.id}
            className={clsx(
              "pointer-events-auto rounded-lg px-4 py-2 text-sm font-medium text-white shadow-lg",
              i.tone === "error" ? "bg-rose-600" : "bg-gray-900"
            )}
          >
            {i.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
