import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import clsx from "clsx";
import { Download, MessageCircle, Phone, Plus, Trash2, X, FileText } from "lucide-react";
import {
  useCreateInvoice,
  useDeleteOrder,
  useOrder,
  useOrdersList,
  usePlaceOrder,
  useUpdateOrder,
} from "../../hooks/useCommerce";
import { useListingsList } from "../../hooks/useListings";
import useGeneralSettings from "../../hooks/useGeneralSettings";
import { useMoney } from "../../hooks/useMoney";
import { useI18n } from "../../i18n/context";
import { useToast } from "../../components/toastContext";
import { Card, EmptyState, ErrorBanner, Field, PageHeader, PaymentBadge, Spinner, StatusBadge } from "../../components/ui";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { Modal } from "../../components/common/Modal";
import { GOVERNORATES, formatTnPhone, governorateName, normalizeTnPhone, telLink, whatsappLink } from "../../lib/tunisia";
import {
  NEXT_STATUSES,
  ORDER_SOURCES,
  type Order,
  type OrderSource,
  type OrderStatus,
  type PaymentMethod,
} from "../../models/OrderModels";

type Tab = OrderStatus | "open" | "all";
const TABS: Tab[] = ["open", "new", "confirmed", "preparing", "shipped", "delivered", "returned", "cancelled", "all"];

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  confirmed: "orders.confirm",
  preparing: "orders.prepare",
  shipped: "orders.ship",
  delivered: "orders.markDelivered",
  returned: "orders.markReturned",
  cancelled: "orders.cancelOrder",
  new: "orders.reopen",
};

function useDateFmt() {
  const { lang } = useI18n();
  const locale = lang === "ar" ? "ar-TN" : lang === "en" ? "en-GB" : "fr-TN";
  return (iso: string) =>
    new Date(iso).toLocaleString(locale, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

function exportCsv(orders: Order[]) {
  const head = ["number", "date", "status", "customer", "phone", "governorate", "city", "address", "subtotal", "discount", "delivery", "total", "payment", "source"];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = orders.map((o) =>
    [o.number, o.created_at, o.status, o.customer_name, o.customer_phone, o.governorate, o.city, o.address, o.subtotal.toFixed(3), o.discount_amount.toFixed(3), o.delivery_fee.toFixed(3), o.total.toFixed(3), o.payment_method, o.source]
      .map(esc)
      .join(",")
  );
  const blob = new Blob(["\ufeff" + [head.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `commandes-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ------------------------------------------------------------------ */
/* Order panel                                                         */
/* ------------------------------------------------------------------ */

function OrderPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const { t, lang } = useI18n();
  const money = useMoney();
  const fmtDate = useDateFmt();
  const toast = useToast();
  const navigate = useNavigate();
  const { shop } = useGeneralSettings();
  const { data: order, isLoading, error } = useOrder(id);
  const update = useUpdateOrder();
  const del = useDeleteOrder();
  const createInvoice = useCreateInvoice();

  const [carrier, setCarrier] = useState("");
  const [tracking, setTracking] = useState("");
  const [note, setNote] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (order) {
      setCarrier(order.carrier);
      setTracking(order.tracking_number);
      setNote(order.internal_note);
    }
  }, [order]);

  const fail = (e: unknown) => toast.show(e instanceof Error ? e.message : t("common.error"), "error");

  const move = async (status: OrderStatus) => {
    if (!order) return;
    try {
      await update.mutateAsync({ id: order.id, patch: { status } });
      toast.show(t(`status.${status}`));
    } catch (e) {
      fail(e);
    }
  };

  const saveDetails = async () => {
    if (!order) return;
    try {
      await update.mutateAsync({ id: order.id, patch: { carrier, tracking_number: tracking, internal_note: note } });
      toast.show(t("common.saved"));
    } catch (e) {
      fail(e);
    }
  };

  const openInvoice = async () => {
    if (!order) return;
    try {
      const inv = order.invoices?.[0] ?? (await createInvoice.mutateAsync(order.id));
      navigate(`/invoices/${inv.id}`);
    } catch (e) {
      fail(e);
    }
  };

  const confirmText = order
    ? t("orders.confirmMessage", {
        name: order.customer_name.split(" ")[0],
        n: order.number,
        shop: shop?.name ?? "",
        total: money(order.total),
        address: [order.address, order.city, governorateName(order.governorate, lang)].filter(Boolean).join(", "),
      })
    : "";
  const wa = order ? whatsappLink(order.customer_phone, confirmText) : null;
  const tel = order ? telLink(order.customer_phone) : null;
  const detailsDirty = order && (carrier !== order.carrier || tracking !== order.tracking_number || note !== order.internal_note);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-title">{order ? t("orders.number", { n: order.number }) : "…"}</h2>
            {order ? (
              <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                <StatusBadge status={order.status} />
                <span>{fmtDate(order.created_at)}</span>
                <span>· {t(`source.${order.source}`)}</span>
              </div>
            ) : null}
          </div>
          <button className="icon-button" onClick={onClose} aria-label={t("common.close")}>
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {isLoading ? <Spinner /> : null}
          <ErrorBanner error={error} />
          {order ? (
            <>
              {/* status actions */}
              {NEXT_STATUSES[order.status].length ? (
                <div className="flex flex-wrap gap-2">
                  {NEXT_STATUSES[order.status].map((s) => (
                    <button
                      key={s}
                      disabled={update.isPending}
                      onClick={() => move(s)}
                      className={clsx(
                        "btn-disabled",
                        s === "cancelled" || s === "returned" ? "ghost-button" : "main-button",
                        "h-9 px-4"
                      )}
                    >
                      {t(ACTION_LABEL[s] ?? `status.${s}`)}
                    </button>
                  ))}
                </div>
              ) : null}

              {/* customer */}
              <section className="rounded-lg border border-gray-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-sm">
                    <div className="font-medium text-gray-900">{order.customer_name}</div>
                    <div className="text-gray-600" dir="ltr">{formatTnPhone(order.customer_phone)}</div>
                    {order.customer_email ? <div className="text-gray-500">{order.customer_email}</div> : null}
                    <div className="mt-2 text-gray-600">
                      {[order.address, order.city].filter(Boolean).join(", ")}
                      {order.governorate ? <div className="font-medium">{governorateName(order.governorate, lang)}</div> : null}
                    </div>
                    {order.note ? <div className="mt-2 rounded bg-amber-50 px-2 py-1 text-amber-800">{order.note}</div> : null}
                  </div>
                  <div className="flex flex-col gap-2">
                    {wa ? (
                      <a className="inline-flex items-center gap-1 rounded-md bg-[#25D366] px-3 py-1.5 text-xs font-medium text-white" href={wa} target="_blank" rel="noreferrer">
                        <MessageCircle className="h-4 w-4" /> {t("orders.whatsappCustomer")}
                      </a>
                    ) : null}
                    {tel ? (
                      <a className="ghost-button inline-flex items-center gap-1 px-3 py-1.5 text-xs" href={tel}>
                        <Phone className="h-4 w-4" /> {t("orders.callCustomer")}
                      </a>
                    ) : null}
                  </div>
                </div>
              </section>

              {/* items */}
              <section>
                <h3 className="mb-2 text-sm font-semibold text-gray-700">{t("orders.items")}</h3>
                <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
                  {order.order_items?.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 p-3 text-sm">
                      {i.image_url ? <img src={i.image_url} alt="" className="h-10 w-10 rounded object-cover" /> : <div className="h-10 w-10 rounded bg-gray-100" />}
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{i.name}</div>
                        <div className="text-xs text-gray-500">
                          {i.quantity} × {money(i.unit_price)}
                        </div>
                      </div>
                      <div className="tabular-nums">{money(i.line_total)}</div>
                    </li>
                  ))}
                </ul>
                <dl className="mt-3 space-y-1 text-sm">
                  <div className="flex justify-between"><dt className="text-gray-500">{t("common.subtotal")}</dt><dd className="tabular-nums">{money(order.subtotal)}</dd></div>
                  {order.discount_amount > 0 ? (
                    <div className="flex justify-between"><dt className="text-gray-500">{t("common.discount")} {order.promo_code ? `(${order.promo_code})` : ""}</dt><dd className="tabular-nums">− {money(order.discount_amount)}</dd></div>
                  ) : null}
                  <div className="flex justify-between"><dt className="text-gray-500">{t("common.delivery")}</dt><dd className="tabular-nums">{order.delivery_fee > 0 ? money(order.delivery_fee) : t("common.free")}</dd></div>
                  <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-semibold"><dt>{t("common.total")}</dt><dd className="tabular-nums">{money(order.total)}</dd></div>
                  <div className="flex justify-between text-xs"><dt className="text-gray-500">{t(`payment.${order.payment_method}`)}</dt><dd><PaymentBadge status={order.payment_status} /></dd></div>
                </dl>
              </section>

              {/* shipping + notes */}
              <section className="grid gap-3 sm:grid-cols-2">
                <Field label={t("orders.carrier")} htmlFor="carrier">
                  <input id="carrier" className="main-input" placeholder="Aramex, First Delivery…" value={carrier} onChange={(e) => setCarrier(e.target.value)} />
                </Field>
                <Field label={t("orders.tracking")} htmlFor="tracking">
                  <input id="tracking" className="main-input" value={tracking} onChange={(e) => setTracking(e.target.value)} />
                </Field>
                <Field label={t("orders.internalNote")} htmlFor="inote" className="sm:col-span-2">
                  <textarea id="inote" rows={2} className="main-input" value={note} onChange={(e) => setNote(e.target.value)} />
                </Field>
                {detailsDirty ? (
                  <div className="sm:col-span-2">
                    <button className="main-button btn-disabled h-9" disabled={update.isPending} onClick={saveDetails}>
                      {t("common.save")}
                    </button>
                  </div>
                ) : null}
              </section>

              {/* history */}
              <section>
                <h3 className="mb-2 text-sm font-semibold text-gray-700">{t("orders.history")}</h3>
                <ol className="space-y-1 text-xs text-gray-500">
                  {[...order.status_history].reverse().map((h, i) => (
                    <li key={i}>
                      {fmtDate(h.at)} — {t(`status.${h.to}`)}
                    </li>
                  ))}
                </ol>
              </section>
            </>
          ) : null}
        </div>

        {order ? (
          <footer className="flex items-center justify-between gap-2 border-t border-gray-100 px-5 py-3">
            <button className="ghost-button inline-flex items-center gap-1 text-rose-600" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-4 w-4" /> {t("common.delete")}
            </button>
            {order.status !== "cancelled" ? (
              <button className="secondary-button btn-disabled inline-flex items-center gap-2" disabled={createInvoice.isPending} onClick={openInvoice}>
                <FileText className="h-4 w-4" />
                {order.invoices?.length ? t("inv.open") : t("inv.create")}
              </button>
            ) : null}
          </footer>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={t("orders.deleteConfirm")}
        confirmLabel={t("common.delete")}
        tone="danger"
        busy={del.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          try {
            await del.mutateAsync(id);
            setConfirmDelete(false);
            onClose();
          } catch (e) {
            fail(e);
          }
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Record an order from WhatsApp, phone, in store…                      */
/* ------------------------------------------------------------------ */

function NewOrderModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { t, lang } = useI18n();
  const money = useMoney();
  const toast = useToast();
  const { shop } = useGeneralSettings();
  const place = usePlaceOrder();
  const { data: catalog } = useListingsList({ page: 1, limit: 100 });

  const [source, setSource] = useState<OrderSource>("whatsapp");
  const [payment, setPayment] = useState<PaymentMethod>("cod");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gov, setGov] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<{ listing_id: string; quantity: number }[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setSource("whatsapp"); setPayment("cod"); setName(""); setPhone(""); setGov(shop?.governorate ?? "");
      setCity(""); setAddress(""); setNote(""); setLines([]); setError("");
    }
  }, [open, shop?.governorate]);

  const items = catalog?.items ?? [];
  const byId = new Map(items.map((l) => [l.id, l]));
  const subtotal = lines.reduce((s, l) => s + (byId.get(l.listing_id)?.price ?? 0) * l.quantity, 0);
  const inStore = source === "in_store";

  const submit = async () => {
    setError("");
    if (!shop) return;
    if (name.trim().length < 2) return setError(`${t("common.name")} ?`);
    if (!inStore && !normalizeTnPhone(phone)) return setError(t("sf.phoneHint"));
    if (!inStore && !gov) return setError(t("sf.chooseGov"));
    if (!lines.length) return setError(t("orders.addItem"));
    try {
      const res = await place.mutateAsync({
        slug: shop.slug,
        source,
        paymentMethod: payment,
        customer: { name, phone, governorate: inStore ? undefined : gov, city, address, note },
        items: lines,
      });
      toast.show(t("orders.created", { n: res.number }));
      onCreated(res.id);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("common.error"));
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !place.isPending && onClose()}
      title={t("orders.new")}
      description={t("orders.manualHint")}
      size="lg"
      footer={
        <>
          <button className="secondary-button" onClick={onClose} disabled={place.isPending}>{t("common.cancel")}</button>
          <button className="main-button btn-disabled" onClick={submit} disabled={place.isPending}>{place.isPending ? t("common.saving") : t("orders.record")}</button>
        </>
      }
    >
      <div className="max-h-[65vh] space-y-4 overflow-y-auto pe-1">
        {error ? <p className="rounded bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("orders.source")} htmlFor="src">
            <select id="src" className="main-input" value={source} onChange={(e) => setSource(e.target.value as OrderSource)}>
              {ORDER_SOURCES.filter((s) => s !== "storefront").map((s) => <option key={s} value={s}>{t(`source.${s}`)}</option>)}
            </select>
          </Field>
          <Field label={t("orders.payment")} htmlFor="pay">
            <select id="pay" className="main-input" value={payment} onChange={(e) => setPayment(e.target.value as PaymentMethod)}>
              {(["cod", "bank_transfer", "online"] as PaymentMethod[]).map((p) => <option key={p} value={p}>{t(`payment.${p}`)}</option>)}
            </select>
          </Field>
          <Field label={t("sf.fullName")} htmlFor="nm"><input id="nm" className="main-input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label={t("common.phone")} htmlFor="ph" hint={t("sf.phoneHint")}><input id="ph" dir="ltr" inputMode="tel" className="main-input" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
          {!inStore ? (
            <>
              <Field label={t("common.governorate")} htmlFor="gv">
                <select id="gv" className="main-input" value={gov} onChange={(e) => setGov(e.target.value)}>
                  <option value="">—</option>
                  {GOVERNORATES.map((g) => <option key={g.code} value={g.code}>{lang === "ar" ? g.ar : g.fr}</option>)}
                </select>
              </Field>
              <Field label={t("common.city")} htmlFor="ct"><input id="ct" className="main-input" value={city} onChange={(e) => setCity(e.target.value)} /></Field>
              <Field label={t("common.address")} htmlFor="ad" className="sm:col-span-2"><input id="ad" className="main-input" value={address} onChange={(e) => setAddress(e.target.value)} /></Field>
            </>
          ) : null}
          <Field label={t("common.note")} htmlFor="nt" className="sm:col-span-2"><input id="nt" className="main-input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </div>

        <div>
          <div className="form-label mb-2">{t("orders.items")}</div>
          <ul className="space-y-2">
            {lines.map((l, i) => {
              const p = byId.get(l.listing_id);
              return (
                <li key={l.listing_id} className="flex items-center gap-2 text-sm">
                  <span className="flex-1 truncate">{p?.name}</span>
                  <span className="text-gray-500">{money(p?.price)}</span>
                  <input
                    type="number"
                    min={1}
                    className="main-input w-20"
                    value={l.quantity}
                    onChange={(e) => setLines((xs) => xs.map((x, j) => (j === i ? { ...x, quantity: Math.max(1, Number(e.target.value) || 1) } : x)))}
                  />
                  <button className="icon-button" aria-label={t("common.delete")} onClick={() => setLines((xs) => xs.filter((_, j) => j !== i))}><X className="h-4 w-4" /></button>
                </li>
              );
            })}
          </ul>
          <select
            className="main-input mt-2"
            value=""
            onChange={(e) => {
              const id = e.target.value;
              if (!id) return;
              setLines((xs) => (xs.some((x) => x.listing_id === id) ? xs : [...xs, { listing_id: id, quantity: 1 }]));
            }}
          >
            <option value="">{t("orders.pickProduct")}</option>
            {items.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} — {money(l.price)}{l.stock !== null && l.stock !== undefined ? ` (${l.stock})` : ""}
              </option>
            ))}
          </select>
          {lines.length ? <div className="mt-3 text-end text-sm text-gray-600">{t("common.subtotal")}: <b className="tabular-nums">{money(subtotal)}</b></div> : null}
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const Orders = () => {
  const { t, lang } = useI18n();
  const money = useMoney();
  const fmtDate = useDateFmt();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>("open");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const openId = params.get("order");

  useEffect(() => {
    const id = window.setTimeout(() => { setQ(search); setPage(1); }, 300);
    return () => window.clearTimeout(id);
  }, [search]);

  const query = useMemo(() => ({ status: tab, q, page, limit: 25 }), [tab, q, page]);
  const { data, isLoading, error, refetch, isFetching } = useOrdersList(query);
  const orders = data?.items ?? [];
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / 25));

  const open = (id: string) => setParams({ order: id });
  const close = () => setParams({});

  return (
    <div>
      <PageHeader
        title={t("orders.title")}
        subtitle={t("orders.subtitle")}
        actions={
          <>
            <button className="secondary-button inline-flex items-center gap-2" onClick={() => exportCsv(orders)} disabled={!orders.length}>
              <Download className="h-4 w-4" /> {t("orders.exportCsv")}
            </button>
            <button className="main-button inline-flex items-center gap-2" onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" /> {t("orders.new")}
            </button>
          </>
        }
      />

      <ErrorBanner error={error} onRetry={() => refetch()} />

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mx-1 flex gap-1 overflow-x-auto pb-1">
            {TABS.map((s) => (
              <button
                key={s}
                onClick={() => { setTab(s); setPage(1); }}
                className={clsx(
                  "whitespace-nowrap rounded-full px-3 py-1 text-sm",
                  tab === s ? "bg-main text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                )}
              >
                {s === "open" ? t("orders.tabOpen") : s === "all" ? t("common.all") : t(`status.${s}`)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            {isFetching ? <Spinner className="text-gray-400" /> : null}
            <input className="main-input lg:w-72" placeholder={t("orders.searchPlaceholder")} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {isLoading ? (
          <div className="p-6"><Spinner /></div>
        ) : orders.length === 0 ? (
          <EmptyState title={t("orders.none")} />
        ) : (
          <>
            {/* desktop table */}
            <table className="hidden w-full text-sm md:table">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-2 text-start">#</th>
                  <th className="px-4 py-2 text-start">{t("common.date")}</th>
                  <th className="px-4 py-2 text-start">{t("common.customer")}</th>
                  <th className="px-4 py-2 text-start">{t("common.governorate")}</th>
                  <th className="px-4 py-2 text-end">{t("common.total")}</th>
                  <th className="px-4 py-2 text-start">{t("orders.payment")}</th>
                  <th className="px-4 py-2 text-start">{t("common.status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((o) => (
                  <tr key={o.id} className="cursor-pointer hover:bg-gray-50" onClick={() => open(o.id)}>
                    <td className="px-4 py-3 font-medium">{o.number}</td>
                    <td className="px-4 py-3 text-gray-500">{fmtDate(o.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{o.customer_name}</div>
                      <div className="text-xs text-gray-500" dir="ltr">{formatTnPhone(o.customer_phone)}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{governorateName(o.governorate, lang)}</td>
                    <td className="px-4 py-3 text-end tabular-nums font-medium">{money(o.total)}</td>
                    <td className="px-4 py-3"><PaymentBadge status={o.payment_status} /></td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* mobile cards */}
            <ul className="divide-y divide-gray-100 md:hidden">
              {orders.map((o) => (
                <li key={o.id}>
                  <button className="flex w-full items-start justify-between gap-3 p-4 text-start" onClick={() => open(o.id)}>
                    <div className="min-w-0">
                      <div className="font-medium">#{o.number} · {o.customer_name}</div>
                      <div className="text-xs text-gray-500">{governorateName(o.governorate, lang)} · {fmtDate(o.created_at)}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="font-medium tabular-nums">{money(o.total)}</span>
                      <StatusBadge status={o.status} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>

            {pages > 1 ? (
              <div className="flex items-center justify-end gap-2 border-t border-gray-100 p-3 text-sm">
                <button className="secondary-button btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t("common.previous")}</button>
                <span className="text-gray-500">{page} / {pages}</span>
                <button className="secondary-button btn-sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>{t("common.next")}</button>
              </div>
            ) : null}
          </>
        )}
      </Card>

      {openId ? <OrderPanel id={openId} onClose={close} /> : null}
      <NewOrderModal open={creating} onClose={() => setCreating(false)} onCreated={open} />
    </div>
  );
};

export default Orders;
