import type { Lang } from "../i18n/dictionaries";

export type Governorate = { code: string; fr: string; ar: string };

/** The 24 governorates (same codes as the tn_governorates table). */
export const GOVERNORATES: Governorate[] = [
  { code: "tunis", fr: "Tunis", ar: "تونس" },
  { code: "ariana", fr: "Ariana", ar: "أريانة" },
  { code: "ben-arous", fr: "Ben Arous", ar: "بن عروس" },
  { code: "manouba", fr: "La Manouba", ar: "منوبة" },
  { code: "nabeul", fr: "Nabeul", ar: "نابل" },
  { code: "zaghouan", fr: "Zaghouan", ar: "زغوان" },
  { code: "bizerte", fr: "Bizerte", ar: "بنزرت" },
  { code: "beja", fr: "Béja", ar: "باجة" },
  { code: "jendouba", fr: "Jendouba", ar: "جندوبة" },
  { code: "kef", fr: "Le Kef", ar: "الكاف" },
  { code: "siliana", fr: "Siliana", ar: "سليانة" },
  { code: "sousse", fr: "Sousse", ar: "سوسة" },
  { code: "monastir", fr: "Monastir", ar: "المنستير" },
  { code: "mahdia", fr: "Mahdia", ar: "المهدية" },
  { code: "sfax", fr: "Sfax", ar: "صفاقس" },
  { code: "kairouan", fr: "Kairouan", ar: "القيروان" },
  { code: "kasserine", fr: "Kasserine", ar: "القصرين" },
  { code: "sidi-bouzid", fr: "Sidi Bouzid", ar: "سيدي بوزيد" },
  { code: "gabes", fr: "Gabès", ar: "قابس" },
  { code: "medenine", fr: "Médenine", ar: "مدنين" },
  { code: "tataouine", fr: "Tataouine", ar: "تطاوين" },
  { code: "gafsa", fr: "Gafsa", ar: "قفصة" },
  { code: "tozeur", fr: "Tozeur", ar: "توزر" },
  { code: "kebili", fr: "Kébili", ar: "قبلي" },
];

const BY_CODE = new Map(GOVERNORATES.map((g) => [g.code, g]));

export function governorateName(code: string | null | undefined, lang: Lang = "fr"): string {
  if (!code) return "";
  const g = BY_CODE.get(code);
  if (!g) return code;
  return lang === "ar" ? g.ar : g.fr;
}

/**
 * Tunisian phone: 8 digits starting 2-9, optional +216 / 00216.
 * Returns the 8 digit national number or null (mirrors normalize_tn_phone in SQL).
 */
export function normalizeTnPhone(input: string | null | undefined): string | null {
  let d = String(input ?? "").replace(/\D/g, "");
  if (/^(00216|216)\d{8}$/.test(d)) d = d.replace(/^(00216|216)/, "");
  return /^[2-9]\d{7}$/.test(d) ? d : null;
}

/** "22123456" -> "22 123 456" */
export function formatTnPhone(phone: string | null | undefined): string {
  const n = normalizeTnPhone(phone);
  if (!n) return phone ?? "";
  return `${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5)}`;
}

/** wa.me link for a Tunisian number, with an optional prefilled message. */
export function whatsappLink(phone: string | null | undefined, text?: string): string | null {
  const n = normalizeTnPhone(phone);
  if (!n) return null;
  const q = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/216${n}${q}`;
}

export function telLink(phone: string | null | undefined): string | null {
  const n = normalizeTnPhone(phone);
  return n ? `tel:+216${n}` : null;
}

export const VAT_RATES = [0, 7, 13, 19] as const;
