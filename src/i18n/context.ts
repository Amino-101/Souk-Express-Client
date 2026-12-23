import { createContext, useContext } from "react";
import type { Lang } from "./dictionaries";

export type I18nValue = {
  lang: Lang;
  dir: "ltr" | "rtl";
  setLang: (l: Lang, persist?: boolean) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  /** True once the visitor picked a language themselves. */
  hasChosen: () => boolean;
};

export const I18nContext = createContext<I18nValue | undefined>(undefined);

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
