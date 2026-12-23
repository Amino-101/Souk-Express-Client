import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import clsx from "clsx";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useI18n } from "../i18n/context";
import { governorateName, normalizeTnPhone } from "../lib/tunisia";
import { roundMoney } from "../lib/money";
import { ordersService } from "../services/Orders/ordersService";
import { paymentService, storefrontService } from "../services/Storefront/storefrontService";
import { Field, Spinner } from "../components/ui";
import type { PaymentMethod } from "../models/OrderModels";
import { canBuy, effectivePrice, useStore } from "./storeContext";

type Customer = { name: string; phone: string; governorate: string; city: string; address: string; note: string };
const SAVED_KEY = "souk.customer";

function loadCustomer(): Customer {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_KEY) || "{}") as Partial<Customer>;
    return { name: "", phone: "", governorate: "", city: "", address: "", ...saved, note: "" };
  } catch {
    return { name: "", phone: "", governorate: "", city: "", address: "", note: "" };
  }
}

export default function CartCheckout() {
  const { store, listings, cart, setQty, removeFromCart, clearCart, money } = useStore();
  const { t, lang } = useI18n();
  const navigate = useNavigate();

  const [c, setC] = useState<Customer>(loadCustomer);
  const methods = useMemo(() => {
    const m: PaymentMethod[] = [];
    if (store.cod_enabled) m.push("cod");
    if (store.online_payment_enabled && paymentService.available) m.push("online");
    if (store.bank_transfer_enabled) m.push("bank_transfer");
    return m;
  }, [store]);
  const [method, setMethod] = useState<PaymentMethod>(methods[0] ?? "cod");
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ code: string; amount: number } | null>(null);
  const [promoMsg, setPromoMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [touched, setTouched] = useState(false);

  const lines = useMemo(
    () =>
      cart
        .map((cl) => {
          const l = listings.find((x) => x.id === cl.listing_id);
          return l ? { l, qty: cl.quantity, unit: effectivePrice(l) } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    [cart, listings]
  );

  // drop items that no longer exist
  useEffect(() => {
    if (!listings.length) return;
    for (const cl of cart) if (!listings.some((l) => l.id === cl.listing_id)) removeFromCart(cl.listing_id);
  }, [cart, listings, removeFromCart]);

  const subtotal = roundMoney(lines.reduce((s, x) => s + x.unit * x.qty, 0));

  // a promo amount depends on the subtotal: re-check when the cart changes
  useEffect(() => {
    if (!promo) return;
    let alive = true;
    storefrontService.checkPromo(store.slug, promo.code, subtotal).then((r) => {
      if (!alive) return;
      if (r.valid) setPromo({ code: promo.code, amount: r.amount ?? 0 });
      else { setPromo(null); setPromoMsg(t("sf.promoInvalid")); }
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);

  const discount = promo?.amount ?? 0;
  const zone = store.delivery_zones.find((z) => z.governorate === c.governorate);
  const delivery = zone ? (zone.free_over !== null && subtotal - discount >= zone.free_over ? 0 : zone.fee) : 0;
  const total = roundMoney(subtotal - discount + delivery);
  const belowMin = subtotal < store.min_order_amount;
  const unavailable = lines.some((x) => !canBuy(x.l) || (x.l.stock != null && x.qty > x.l.stock));

  const errors = {
    name: c.name.trim().length < 2,
    phone: !normalizeTnPhone(c.phone),
    governorate: !c.governorate,
    address: c.address.trim().length < 3,
  };
  const formOk = !Object.values(errors).some(Boolean);

  const applyPromo = async () => {
    setPromoMsg("");
    const code = promoInput.trim();
    if (!code) return;
    const r = await storefrontService.checkPromo(store.slug, code, subtotal);
    if (r.valid) {
      setPromo({ code: r.code ?? code.toUpperCase(), amount: r.amount ?? 0 });
    } else {
      setPromo(null);
      setPromoMsg(r.reason === "min_order" && r.min_order ? t("sf.promoMin", { amount: money(r.min_order) }) : t("sf.promoInvalid"));
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setError("");
    if (!formOk || !lines.length || belowMin || unavailable) return;
    setSubmitting(true);
    try {
      const res = await ordersService.place({
        slug: store.slug,
        customer: { name: c.name, phone: c.phone, governorate: c.governorate, city: c.city, address: c.address, note: c.note },
        items: lines.map((x) => ({ listing_id: x.l.id, quantity: x.qty })),
        paymentMethod: method,
        promoCode: promo?.code ?? null,
      });
      localStorage.setItem(SAVED_KEY, JSON.stringify({ ...c, note: "" }));
      clearCart();
      if (method === "online") {
        try {
          window.location.href = await paymentService.startKonnect(res.id);
          return;
        } catch {
          // order exists; the receipt page offers to retry the payment
        }
      }
      navigate(`/s/${store.slug}/order/${res.id}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setSubmitting(false);
    }
  };

  if (!lines.length) {
    return (
      <div className="py-16 text-center">
        <p className="text-gray-500">{t("sf.emptyCart")}</p>
        <Link to={`/s/${store.slug}`} className="mt-4 inline-block rounded-lg px-4 py-2 font-medium text-white" style={{ background: "var(--sf)" }}>
          {t("sf.continue")}
        </Link>
      </div>
    );
  }

  const set = (k: keyof Customer) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setC((x) => ({ ...x, [k]: e.target.value }));
  const bad = (k: keyof typeof errors) => (touched && errors[k] ? "border-rose-400" : "");

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-5" noValidate>
      <div className="space-y-6 lg:col-span-3">
        <section className="rounded-xl border border-gray-200 bg-white">
          <h2 className="border-b border-gray-100 px-4 py-3 font-semibold">{t("sf.cart")}</h2>
          <ul className="divide-y divide-gray-100">
            {lines.map(({ l, qty, unit }) => (
              <li key={l.id} className="flex items-center gap-3 p-4">
                {l.images[0]?.url ? <img src={l.images[0].url} alt="" className="h-16 w-16 rounded-lg object-cover" /> : <div className="h-16 w-16 rounded-lg bg-gray-100" />}
                <div className="min-w-0 flex-1">
                  <Link to={`/s/${store.slug}/p/${l.id}`} className="line-clamp-2 text-sm font-medium hover:underline">{l.name}</Link>
                  <div className="text-sm text-gray-500">{money(unit)}</div>
                  {!canBuy(l) || (l.stock != null && qty > l.stock) ? (
                    <div className="text-xs text-rose-600">{l.stock ? t("sf.inStock", { n: l.stock }) : t("sf.outOfStock")}</div>
                  ) : null}
                </div>
                <div className="flex items-center rounded-lg border border-gray-300">
                  <button type="button" className="p-2" onClick={() => setQty(l.id, qty - 1)} aria-label="-"><Minus className="h-3 w-3" /></button>
                  <span className="w-7 text-center text-sm tabular-nums">{qty}</span>
                  <button type="button" className="p-2" onClick={() => setQty(l.id, qty + 1)} aria-label="+"><Plus className="h-3 w-3" /></button>
                </div>
                <button type="button" className="p-2 text-gray-400 hover:text-rose-600" onClick={() => removeFromCart(l.id)} aria-label={t("common.delete")}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-4">
          <h2 className="mb-4 font-semibold">{t("sf.yourInfo")}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("sf.fullName")} htmlFor="cn"><input id="cn" autoComplete="name" className={`main-input ${bad("name")}`} value={c.name} onChange={set("name")} /></Field>
            <Field label={t("common.phone")} htmlFor="cp" hint={t("sf.phoneHint")}>
              <input id="cp" dir="ltr" type="tel" inputMode="tel" autoComplete="tel" className={`main-input ${bad("phone")}`} placeholder="22 123 456" value={c.phone} onChange={set("phone")} />
            </Field>
            <Field label={t("common.governorate")} htmlFor="cg">
              <select id="cg" className={`main-input ${bad("governorate")}`} value={c.governorate} onChange={set("governorate")}>
                <option value="">{t("sf.chooseGov")}</option>
                {store.delivery_zones.map((z) => (
                  <option key={z.governorate} value={z.governorate}>
                    {governorateName(z.governorate, lang)} — {z.free_over !== null && subtotal - discount >= z.free_over ? t("common.free") : money(z.fee)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("common.city")} htmlFor="cc"><input id="cc" autoComplete="address-level2" className="main-input" value={c.city} onChange={set("city")} /></Field>
            <Field label={t("common.address")} htmlFor="ca" className="sm:col-span-2">
              <input id="ca" autoComplete="street-address" className={`main-input ${bad("address")}`} placeholder={t("sf.addressHint")} value={c.address} onChange={set("address")} />
            </Field>
            <Field label={t("common.note")} htmlFor="cno" className="sm:col-span-2">
              <textarea id="cno" rows={2} className="main-input" placeholder={t("sf.notePlaceholder")} value={c.note} onChange={set("note")} />
            </Field>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-4">
          <h2 className="mb-3 font-semibold">{t("sf.payment")}</h2>
          <div className="space-y-2">
            {methods.map((m) => (
              <label key={m} className={clsx("flex cursor-pointer items-center gap-3 rounded-lg border p-3", method === m ? "border-2" : "border-gray-200")} style={method === m ? { borderColor: "var(--sf)" } : undefined}>
                <input type="radio" name="pm" checked={method === m} onChange={() => setMethod(m)} />
                <span className="text-sm font-medium">{t(`payment.${m}`)}</span>
              </label>
            ))}
          </div>
        </section>
      </div>

      <aside className="lg:col-span-2">
        <div className="sticky top-20 space-y-4 rounded-xl border border-gray-200 bg-white p-4">
          <div>
            <label className="form-label" htmlFor="promo">{t("sf.promo")}</label>
            <div className="mt-1 flex gap-2">
              <input id="promo" className="main-input uppercase" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} />
              <button type="button" className="secondary-button px-3" onClick={applyPromo}>{t("sf.apply")}</button>
            </div>
            {promoMsg ? <p className="mt-1 text-xs text-rose-600">{promoMsg}</p> : null}
            {promo ? <p className="mt-1 text-xs text-emerald-700">✓ {promo.code}</p> : null}
          </div>

          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">{t("common.subtotal")}</dt><dd className="tabular-nums">{money(subtotal)}</dd></div>
            {discount > 0 ? <div className="flex justify-between text-emerald-700"><dt>{t("common.discount")}</dt><dd className="tabular-nums">− {money(discount)}</dd></div> : null}
            <div className="flex justify-between">
              <dt className="text-gray-500">{c.governorate ? t("sf.deliveryTo", { gov: governorateName(c.governorate, lang) }) : t("common.delivery")}</dt>
              <dd className="tabular-nums">{c.governorate ? (delivery ? money(delivery) : t("common.free")) : "—"}</dd>
            </div>
            <div className="flex justify-between border-t border-gray-100 pt-2 text-lg font-bold"><dt>{t("common.total")}</dt><dd className="tabular-nums">{money(total)}</dd></div>
          </dl>

          {belowMin ? <p className="text-sm text-amber-700">{t("sf.minOrder", { amount: money(store.min_order_amount) })}</p> : null}
          {error ? <p className="rounded bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}

          <button
            type="submit"
            disabled={submitting || belowMin || unavailable || !methods.length}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 font-semibold text-white disabled:opacity-50"
            style={{ background: "var(--sf)" }}
          >
            {submitting ? <Spinner /> : null}
            {submitting ? t("sf.placing") : t("sf.placeOrder")}
          </button>
          {method === "cod" ? <p className="text-center text-xs text-gray-500">{t("pay.codHint")}</p> : null}
        </div>
      </aside>
    </form>
  );
}
