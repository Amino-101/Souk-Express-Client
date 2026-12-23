import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { useI18n } from "../i18n/context";
import { paymentService, storefrontService } from "../services/Storefront/storefrontService";
import { whatsappLink } from "../lib/tunisia";
import { Spinner } from "../components/ui";
import { useStore } from "./storeContext";

export default function OrderReceipt() {
  const { orderId = "" } = useParams();
  const [params] = useSearchParams();
  const { store, money } = useStore();
  const { t } = useI18n();
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");

  const { data: r, isLoading } = useQuery({
    queryKey: ["receipt", orderId],
    queryFn: () => storefrontService.receipt(orderId),
  });

  if (isLoading) return <Spinner />;
  if (!r) return <p className="py-16 text-center text-gray-500">{t("common.error")}</p>;

  const paymentResult = params.get("payment");
  const wa = whatsappLink(store.whatsapp, t("orders.number", { n: r.number }));

  const retryPayment = async () => {
    setPaying(true);
    setPayError("");
    try {
      window.location.href = await paymentService.startKonnect(r.id);
    } catch (e) {
      setPayError(e instanceof Error ? e.message : t("common.error"));
      setPaying(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12" style={{ color: "var(--sf)" }} />
        <h1 className="mt-3 text-xl font-semibold">{t("sf.thanks", { name: r.customer_name })}</h1>
        <p className="mt-1 text-gray-600">{t("sf.orderReceived", { n: r.number })}</p>

        {paymentResult === "success" || r.payment_status === "paid" ? (
          <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{t("sf.paymentSuccess")}</p>
        ) : null}

        {r.payment_method === "cod" ? <p className="mt-4 text-sm text-gray-600">{t("sf.weWillCall")}</p> : null}

        {r.payment_method === "bank_transfer" && r.shop.bank_rib ? (
          <div className="mt-4 rounded-lg bg-gray-50 p-3 text-sm">
            <p className="text-gray-600">{t("sf.bankInstructions")}</p>
            <p className="mt-2 font-mono text-base font-semibold" dir="ltr">{r.shop.bank_rib}</p>
          </div>
        ) : null}

        {r.payment_method === "online" && r.payment_status !== "paid" ? (
          <div className="mt-4">
            {paymentResult === "failed" ? <p className="mb-2 text-sm text-rose-600">{t("sf.paymentFailed")}</p> : null}
            <button className="rounded-lg px-5 py-2.5 font-medium text-white disabled:opacity-50" style={{ background: "var(--sf)" }} disabled={paying} onClick={retryPayment}>
              {t("sf.payNow")} · {money(r.total)}
            </button>
            {payError ? <p className="mt-2 text-sm text-rose-600">{payError}</p> : null}
          </div>
        ) : null}
      </div>

      <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4">
        <ul className="divide-y divide-gray-100 text-sm">
          {r.items.map((i, k) => (
            <li key={k} className="flex justify-between gap-3 py-2">
              <span>{i.quantity} × {i.name}</span>
              <span className="tabular-nums">{money(i.line_total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-1 border-t border-gray-100 pt-2 text-sm">
          <div className="flex justify-between"><dt className="text-gray-500">{t("common.subtotal")}</dt><dd className="tabular-nums">{money(r.subtotal)}</dd></div>
          {Number(r.discount_amount) > 0 ? <div className="flex justify-between"><dt className="text-gray-500">{t("common.discount")}</dt><dd className="tabular-nums">− {money(r.discount_amount)}</dd></div> : null}
          <div className="flex justify-between"><dt className="text-gray-500">{t("common.delivery")}</dt><dd className="tabular-nums">{Number(r.delivery_fee) ? money(r.delivery_fee) : t("common.free")}</dd></div>
          <div className="flex justify-between text-base font-bold"><dt>{t("common.total")}</dt><dd className="tabular-nums">{money(r.total)}</dd></div>
        </dl>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        {wa ? (
          <a href={wa} target="_blank" rel="noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 py-3 font-medium text-white">
            <MessageCircle className="h-5 w-5" /> WhatsApp
          </a>
        ) : null}
        <Link to={`/s/${store.slug}`} className="flex flex-1 items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-3 font-medium">
          {t("sf.continue")}
        </Link>
      </div>
    </div>
  );
}
