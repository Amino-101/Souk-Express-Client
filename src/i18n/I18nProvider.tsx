import React, { useCallback, useEffect, useMemo, useState } from "react";
import { DICTIONARIES, type Lang } from "./dictionaries";
import { I18nContext, type I18nValue } from "./context";

const STORAGE_KEY = "souk.lang";

function initialLang(): Lang {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "fr" || saved === "ar" || saved === "en") return saved;
  const nav = navigator.language?.slice(0, 2);
  if (nav === "ar") return "ar";
  if (nav === "en") return "en";
  return "fr";
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = useCallback((l: Lang, persist = true) => {
    setLangState(l);
    if (persist) localStorage.setItem(STORAGE_KEY, l);
  }, []);

  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      let s = DICTIONARIES[lang][key] ?? DICTIONARIES.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          s = s.split(`{${k}}`).join(String(v));
        }
      }
      return s;
    },
    [lang]
  );

  const hasChosen = useCallback(() => localStorage.getItem(STORAGE_KEY) !== null, []);

  const value: I18nValue = useMemo(
    () => ({ lang, dir, setLang, t, hasChosen }),
    [lang, dir, setLang, t, hasChosen]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
