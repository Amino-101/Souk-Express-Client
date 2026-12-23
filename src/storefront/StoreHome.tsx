import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { useI18n } from "../i18n/context";
import { useToast } from "../components/toastContext";
import { canBuy, effectivePrice, useStore } from "./storeContext";
import type { Listing } from "../models/ListingModels";

export function ProductCard({ l }: { l: Listing }) {
  const { store, addToCart, money } = useStore();
  const { t } = useI18n();
  const toast = useToast();
  const price = effectivePrice(l);
  const discounted = price < l.price;
  const buyable = canBuy(l);

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white">
      <Link to={`/s/${store.slug}/p/${l.id}`} className="relative block aspect-square bg-gray-100">
        {l.images[0]?.url ? (
          <img src={l.images[0].url} alt={l.images[0].alt || l.name} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
        ) : null}
        {discounted ? (
          <span className="absolute start-2 top-2 rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
            −{Math.round((1 - price / l.price) * 100)}%
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col p-3">
        <Link to={`/s/${store.slug}/p/${l.id}`} className="line-clamp-2 text-sm font-medium text-gray-900 hover:underline">
          {l.name}
        </Link>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-semibold" style={{ color: "var(--sf)" }}>{money(price)}</span>
          {discounted ? <span className="text-xs text-gray-400 line-through">{money(l.price)}</span> : null}
        </div>
        <button
          disabled={!buyable}
          onClick={() => {
            addToCart(l.id);
            toast.show(t("sf.added"));
          }}
          className={clsx(
            "mt-auto rounded-lg px-3 py-2 text-sm font-medium",
            buyable ? "text-white hover:opacity-90" : "cursor-not-allowed bg-gray-100 text-gray-400"
          )}
          style={buyable ? { background: "var(--sf)", marginTop: "0.75rem" } : { marginTop: "0.75rem" }}
        >
          {buyable ? t("sf.addToCart") : l.availability === "coming_soon" ? t("sf.comingSoon") : t("sf.outOfStock")}
        </button>
      </div>
    </div>
  );
}

export default function StoreHome() {
  const { store, listings } = useStore();
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);

  const usedCats = useMemo(() => {
    const used = new Set(listings.flatMap((l) => l.categories));
    return store.categories.filter((c) => used.has(c.id));
  }, [listings, store.categories]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return listings.filter(
      (l) =>
        (!cat || l.categories.includes(cat)) &&
        (!term || l.name.toLowerCase().includes(term) || (l.description ?? "").toLowerCase().includes(term))
    );
  }, [listings, q, cat]);

  return (
    <div>
      {store.tagline || store.about ? (
        <section className="mb-6 rounded-2xl p-6 text-white" style={{ background: "var(--sf)" }}>
          {store.tagline ? <h1 className="text-2xl font-bold">{store.tagline}</h1> : null}
          {store.about ? <p className="mt-2 max-w-2xl text-sm opacity-90">{store.about}</p> : null}
        </section>
      ) : null}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input className="main-input sm:max-w-xs" placeholder={t("sf.search")} value={q} onChange={(e) => setQ(e.target.value)} />
        {usedCats.length ? (
          <div className="-mx-1 flex gap-2 overflow-x-auto pb-1">
            {[{ id: null as string | null, name: t("sf.allProducts") }, ...usedCats].map((c) => (
              <button
                key={c.id ?? "all"}
                onClick={() => setCat(c.id)}
                className={clsx("whitespace-nowrap rounded-full border px-3 py-1 text-sm", cat === c.id ? "border-transparent text-white" : "border-gray-200 bg-white text-gray-700")}
                style={cat === c.id ? { background: "var(--sf)" } : undefined}
              >
                {c.name}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-gray-500">{t("sf.noProducts")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {filtered.map((l) => <ProductCard key={l.id} l={l} />)}
        </div>
      )}
    </div>
  );
}
