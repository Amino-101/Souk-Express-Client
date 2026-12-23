import { createContext, useContext } from "react";

export type ToastTone = "success" | "error";
export const ToastContext = createContext<{ show: (text: string, tone?: ToastTone) => void } | undefined>(
  undefined
);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
