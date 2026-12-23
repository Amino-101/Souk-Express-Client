import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { useI18n } from "../i18n/context";
import { whatsappLink } from "../lib/tunisia";
import { canBuy, effectivePrice, useStore } from "./storeContext";

export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { store, listings, addToCart, money } = useStore();
  const { t } = useI18n();
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);

  const l = listings.find((x) => x.id === id);
  if (!l) {
    return (
      <div className="py-16 text-center">
        <p className="text-gray-500">{t("sf.noProducts")}</p>
        <Link to={`/s/${store.slug}`} className="mt-3 inline-block underline">{t("sf.continue")}</Link>
      </div>
    );
  }

  const price = effectivePrice(l);
  const buyable = canBuy(l);
  const wa = whatsappLink(store.whatsapp, t("sf.whatsappOrder", { items: `${qty} × ${l.name} (${money(price)})` }));
  const shownFields = (l.customFields ?? []).filter((f) => f.value !== null && f.value !== undefined && f.value !== "");

  return (
    <div>
      <Link to={`/s/${store.slug}`} className="mb-4 inline-flex items-center gap-1 text-sm text-gray-600 hover:underline">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t("sf.continue")}
      </Link>
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl border border-gray-200 bg-white">
            {l.images[img]?.url ? <img src={l.images[img].url} alt={l.images[img].alt || l.name} className="h-full w-full object-contain" /> : null}
          </div>
          {l.images.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {l.images.map((im, i) => (
                <button key={im.url} onClick={() => setImg(i)} className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${i === img ? "" : "border-transparent"}`} style={i === img ? { borderColor: "var(--sf)" } : undefined}>
                  <img src={im.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{l.name}</h1>
          <div className="mt-2 flex items-baseline gap-3">
            <span className="text-2xl font-bold" style={{ color: "var(--sf)" }}>{money(price)}</span>
            {price < l.price ? <span className="text-gray-400 line-through">{money(l.price)}</span> : null}
          </div>
          {l.stock !== null && l.stock !== undefined && l.stock > 0 && l.stock <= 5 ? (
            <p className="mt-1 text-sm text-amber-600">{t("sf.inStock", { n: l.stock })}</p>
          ) : null}

          {buyable ? (
            <div className="mt-6 flex items-center gap-3">
              <div className="flex items-center rounded-lg border border-gray-300 bg-white">
                <button className="px-3 py-2" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="-">−</button>
                <span className="w-8 text-center tabular-nums">{qty}</span>
                <button className="px-3 py-2" onClick={() => setQty((q) => Math.min(l.stock ?? 1000, q + 1))} aria-label="+">+</button>
              </div>
              <button
                className="flex-1 rounded-lg px-4 py-3 font-medium text-white hover:opacity-90"
                style={{ background: "var(--sf)" }}
                onClick={() => {
                  addToCart(l.id, qty);
                  navigate(`/s/${store.slug}/cart`);
                }}
              >
                {t("sf.addToCart")}
              </button>
            </div>
          ) : (
            <p className="mt-6 rounded-lg bg-gray-100 px-4 py-3 text-center text-gray-500">
              {l.availability === "coming_soon" ? t("sf.comingSoon") : t("sf.outOfStock")}
            </p>
          )}

          {wa ? (
            <a href={wa} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-[#25D366] px-4 py-3 font-medium text-[#128C7E]">
              <MessageCircle className="h-5 w-5" /> {t("sf.orderByWhatsapp")}
            </a>
          ) : null}

          {l.description ? <p className="mt-6 whitespace-pre-line text-gray-700">{l.description}</p> : null}

          {shownFields.length ? (
            <dl className="mt-6 divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white text-sm">
              {shownFields.map((f) => (
                <div key={f.key} className="flex justify-between gap-4 px-4 py-2">
                  <dt className="text-gray-500">{f.key}</dt>
                  <dd className="text-gray-900">
                    {typeof f.value === "boolean" ? (f.value ? t("common.yes") : t("common.no")) : String(f.value)}
                    {f.unit ? ` ${f.unit}` : ""}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
    </div>
  );
}
