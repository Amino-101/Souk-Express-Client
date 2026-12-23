import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Outlet, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Facebook, Instagram, MessageCircle, Phone, ShoppingCart } from "lucide-react";
import { storefrontService } from "../services/Storefront/storefrontService";
import { useI18n } from "../i18n/context";
import { LANGS, type Lang } from "../i18n/dictionaries";
import { formatMoney } from "../lib/money";
import { formatTnPhone, telLink, whatsappLink } from "../lib/tunisia";
import { Spinner } from "../components/ui";
import { StoreContext, type CartLine, type StoreCtx } from "./storeContext";

const DAY_KEYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

function loadCart(slug: string): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(`souk.cart.${slug}`) || "[]");
    return Array.isArray(raw) ? raw.filter((l) => l && typeof l.listing_id === "string" && l.quantity > 0) : [];
  } catch {
    return [];
  }
}

/** Remount per shop so one shop's cart is never saved under another's key. */
export default function StorefrontLayout() {
  const { slug = "" } = useParams();
  return <Storefront key={slug} slug={slug} />;
}

function Storefront({ slug }: { slug: string }) {
  const { t, lang, setLang, hasChosen } = useI18n();

  const storeQ = useQuery({
    queryKey: ["storefront", slug],
    queryFn: () => storefrontService.get(slug),
    staleTime: 60_000,
  });
  const store = storeQ.data ?? null;

  const listingsQ = useQuery({
    queryKey: ["storefront", slug, "listings"],
    queryFn: () => storefrontService.listings(store!.id),
    enabled: Boolean(store?.id),
    staleTime: 60_000,
  });

  const [cart, setCart] = useState<CartLine[]>(() => loadCart(slug));
  useEffect(() => localStorage.setItem(`souk.cart.${slug}`, JSON.stringify(cart)), [slug, cart]);

  // shop language by default, unless the visitor picked one
  useEffect(() => {
    if (store && !hasChosen()) setLang(store.language, false);
  }, [store, hasChosen, setLang]);

  useEffect(() => {
    if (store) document.title = store.name;
  }, [store]);

  const addToCart = useCallback((id: string, qty = 1) => {
    setCart((xs) => {
      const found = xs.find((x) => x.listing_id === id);
      if (found) return xs.map((x) => (x.listing_id === id ? { ...x, quantity: Math.min(1000, x.quantity + qty) } : x));
      return [...xs, { listing_id: id, quantity: qty }];
    });
  }, []);
  const setQty = useCallback((id: string, qty: number) => {
    setCart((xs) => xs.map((x) => (x.listing_id === id ? { ...x, quantity: Math.max(1, Math.min(1000, qty)) } : x)));
  }, []);
  const removeFromCart = useCallback((id: string) => setCart((xs) => xs.filter((x) => x.listing_id !== id)), []);
  const clearCart = useCallback(() => setCart([]), []);

  const value: StoreCtx | null = useMemo(
    () =>
      store
        ? {
            store,
            listings: listingsQ.data ?? [],
            cart,
            addToCart,
            setQty,
            removeFromCart,
            clearCart,
            money: (n) => formatMoney(n, store.currency, lang),
          }
        : null,
    [store, listingsQ.data, cart, addToCart, setQty, removeFromCart, clearCart, lang]
  );

  if (storeQ.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="h-6 w-6 text-gray-400" />
      </div>
    );
  }

  if (!store || !value) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 px-6 text-center">
        <h1 className="text-xl font-semibold">{t("sf.notFound")}</h1>
        <p className="text-gray-500">{t("sf.notFoundHint")}</p>
      </div>
    );
  }

  const count = cart.reduce((s, l) => s + l.quantity, 0);
  const wa = whatsappLink(store.whatsapp);
  const tel = telLink(store.phone);
  const openDays = DAY_KEYS.filter((d) => store.working_days?.[d]);
  const dayName = (d: string) =>
    new Date(2024, 0, 1 + DAY_KEYS.indexOf(d as (typeof DAY_KEYS)[number])).toLocaleDateString(
      lang === "ar" ? "ar-TN" : lang === "en" ? "en-GB" : "fr-TN",
      { weekday: "short" }
    );

  return (
    <StoreContext.Provider value={value}>
      <div className="flex min-h-screen flex-col bg-gray-50" style={{ ["--sf" as string]: store.primary_color }}>
        {!store.published ? (
          <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">{t("sf.preview")}</div>
        ) : null}

        <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
            <Link to={`/s/${store.slug}`} className="flex min-w-0 items-center gap-3">
              {store.logo_url ? (
                <img src={store.logo_url} alt="" className="h-10 w-10 rounded-lg object-contain" />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-lg text-lg font-bold text-white" style={{ background: "var(--sf)" }}>
                  {store.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="truncate text-lg font-semibold text-gray-900">{store.name}</span>
            </Link>
            <div className="flex items-center gap-2">
              <select
                aria-label={t("common.language")}
                className="h-9 rounded-md border border-gray-200 bg-white px-1 text-sm"
                value={lang}
                onChange={(e) => setLang(e.target.value as Lang)}
              >
                {LANGS.map((l) => <option key={l.code} value={l.code}>{l.code.toUpperCase()}</option>)}
              </select>
              <Link
                to={`/s/${store.slug}/cart`}
                className="relative inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium text-white"
                style={{ background: "var(--sf)" }}
                aria-label={t("sf.cart")}
              >
                <ShoppingCart className="h-4 w-4" />
                <span className="hidden sm:inline">{t("sf.cart")}</span>
                {count ? <span className="rounded-full bg-white px-1.5 text-xs font-bold" style={{ color: "var(--sf)" }}>{count}</span> : null}
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
          {listingsQ.isLoading ? <Spinner className="text-gray-400" /> : <Outlet />}
        </main>

        <footer className="border-t border-gray-200 bg-white">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm text-gray-600 sm:grid-cols-3">
            <div>
              <div className="font-semibold text-gray-900">{store.name}</div>
              {store.tagline ? <p className="mt-1">{store.tagline}</p> : null}
              {store.address ? <p className="mt-2">{[store.address, store.city].filter(Boolean).join(", ")}</p> : null}
            </div>
            <div>
              <div className="font-semibold text-gray-900">{t("sf.contactUs")}</div>
              <div className="mt-2 flex flex-col gap-1">
                {wa ? <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:underline"><MessageCircle className="h-4 w-4" /> WhatsApp <span dir="ltr">{formatTnPhone(store.whatsapp)}</span></a> : null}
                {tel ? <a href={tel} className="inline-flex items-center gap-2 hover:underline"><Phone className="h-4 w-4" /> <span dir="ltr">{formatTnPhone(store.phone)}</span></a> : null}
                <div className="mt-1 flex gap-3">
                  {store.facebook_url ? <a href={store.facebook_url} target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook className="h-5 w-5" /></a> : null}
                  {store.instagram_url ? <a href={store.instagram_url} target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram className="h-5 w-5" /></a> : null}
                  {store.tiktok_url ? <a href={store.tiktok_url} target="_blank" rel="noreferrer" className="text-xs font-semibold">TikTok</a> : null}
                </div>
              </div>
            </div>
            <div>
              <div className="font-semibold text-gray-900">{t("sf.openHours")}</div>
              <p className="mt-2">
                {store.works_24_7
                  ? t("sf.open247")
                  : `${openDays.map(dayName).join(", ")} · ${store.working_hours?.from ?? ""} – ${store.working_hours?.to ?? ""}`}
              </p>
            </div>
          </div>
          <div className="pb-6 text-center text-xs text-gray-400">{t("sf.poweredBy")}</div>
        </footer>

        {wa ? (
          <a
            href={wa}
            target="_blank"
            rel="noreferrer"
            aria-label="WhatsApp"
            className="fixed bottom-5 end-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg"
          >
            <MessageCircle className="h-7 w-7" />
          </a>
        ) : null}
      </div>
    </StoreContext.Provider>
  );
}
