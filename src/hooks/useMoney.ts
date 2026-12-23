import { useCallback } from "react";
import { useI18n } from "../i18n/context";
import { formatMoney } from "../lib/money";
import useGeneralSettings from "./useGeneralSettings";

/** Format amounts in the shop's currency and the current UI language. */
export function useMoney() {
  const { lang } = useI18n();
  const { shop } = useGeneralSettings();
  const currency = shop?.currency || "TND";
  return useCallback((n: number | string | null | undefined) => formatMoney(n, currency, lang), [currency, lang]);
}
