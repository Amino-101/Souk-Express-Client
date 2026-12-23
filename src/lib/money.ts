import type { Lang } from "../i18n/dictionaries";

// Currencies with 3 decimals (the Tunisian dinar has 1000 millimes)
const THREE_DECIMALS = new Set(["TND", "LYD", "KWD", "BHD", "OMR", "JOD", "IQD"]);

export function currencyDecimals(currency = "TND"): number {
  return THREE_DECIMALS.has(currency.toUpperCase()) ? 3 : 2;
}

const LOCALES: Record<Lang, string> = { fr: "fr-TN", ar: "ar-TN", en: "en-GB" };

export function currencySymbol(currency = "TND", lang: Lang = "fr"): string {
  if (currency === "TND") return lang === "ar" ? "د.ت" : "DT";
  if (currency === "EUR") return "€";
  if (currency === "USD") return "$";
  return currency;
}

/** 70.9 -> "70,900 DT" (fr) / "70,900 د.ت" (ar) / "70.900 DT" (en) */
export function formatMoney(
  amount: number | string | null | undefined,
  currency = "TND",
  lang: Lang = "fr"
): string {
  const d = currencyDecimals(currency);
  const n = Number(amount) || 0;
  const num = new Intl.NumberFormat(LOCALES[lang] ?? "fr-TN", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  }).format(n);
  return `${num} ${currencySymbol(currency, lang)}`;
}

/**
 * Parse what a shop owner types: "12,5", "12.500", "1 250,750".
 * Comma or dot is the decimal separator. Returns null if not a number.
 */
export function parseMoney(input: string | number | null | undefined): number | null {
  if (typeof input === "number") return Number.isFinite(input) ? input : null;
  const s = String(input ?? "").replace(/[\s\u00a0\u202f]/g, "").replace(",", ".");
  if (!/^\d+(\.\d{0,3})?$/.test(s)) return null;
  return Math.round(Number(s) * 1000) / 1000;
}

/** Round to millimes, avoiding float drift. */
export function roundMoney(n: number): number {
  return Math.round(n * 1000) / 1000;
}
