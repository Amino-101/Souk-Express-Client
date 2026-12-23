import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { useInvoice } from "../../hooks/useCommerce";
import { useI18n } from "../../i18n/context";
import { formatMoney } from "../../lib/money";
import { formatTnPhone, governorateName } from "../../lib/tunisia";
import { ErrorBanner, Spinner } from "../../components/ui";

/** Printable invoice (A4). Amounts use the currency stored on the invoice. */
const InvoiceView = () => {
  const { id } = useParams();
  const { t, lang } = useI18n();
  const { data: inv, isLoading, error } = useInvoice(id);

  if (isLoading) return <Spinner />;
  if (error || !inv) return <ErrorBanner error={error ?? new Error(t("common.error"))} />;

  const cur = inv.seller.currency || "TND";
  const m = (n: number) => formatMoney(n, cur, lang);
  const locale = lang === "ar" ? "ar-TN" : lang === "en" ? "en-GB" : "fr-TN";

  return (
    <div>
      <div className="no-print mb-4 flex items-center justify-between">
        <Link to="/invoices" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-main">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t("inv.title")}
        </Link>
        <button className="main-button inline-flex items-center gap-2" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> {t("common.print")}
        </button>
      </div>

      <article className="print-sheet mx-auto max-w-3xl rounded-xl border border-gray-200 bg-white p-8 text-sm text-gray-800 shadow-sm sm:p-10">
        <header className="flex flex-col justify-between gap-6 sm:flex-row">
          <div>
            <div className="text-lg font-semibold text-title">{inv.seller.name}</div>
            {inv.seller.name !== inv.seller.shop_name ? <div className="text-gray-500">{inv.seller.shop_name}</div> : null}
            <div className="mt-2 text-gray-600">
              {[inv.seller.address, inv.seller.city, governorateName(inv.seller.governorate, lang)].filter(Boolean).join(", ")}
            </div>
            {inv.seller.phone ? <div className="text-gray-600" dir="ltr">{formatTnPhone(inv.seller.phone)}</div> : null}
            {inv.seller.email ? <div className="text-gray-600">{inv.seller.email}</div> : null}
            <div className="mt-2">
              <span className="text-gray-500">{t("inv.mf")} : </span>
              <span className="font-medium">{inv.seller.matricule_fiscal || "—"}</span>
            </div>
            {!inv.seller.vat_registered ? <div className="text-xs text-gray-500">{t("inv.notVatRegistered")}</div> : null}
          </div>
          <div className="sm:text-end">
            <div className="text-2xl font-bold uppercase tracking-wide text-main">{t("inv.heading")}</div>
            <div className="mt-1">
              {t("inv.number")} <b>{inv.number}</b>
            </div>
            <div className="text-gray-600">
              {t("inv.date")} : {new Date(inv.issued_at).toLocaleDateString(locale)}
            </div>
            {inv.orders?.number ? <div className="text-gray-600">{t("orders.number", { n: inv.orders.number })}</div> : null}
          </div>
        </header>

        <section className="mt-8 rounded-lg bg-gray-50 p-4">
          <div className="text-xs font-semibold uppercase text-gray-500">{t("inv.client")}</div>
          <div className="mt-1 font-medium">{inv.customer.name}</div>
          <div className="text-gray-600">
            {[inv.customer.address, inv.customer.city, governorateName(inv.customer.governorate, lang)].filter(Boolean).join(", ")}
          </div>
          {inv.customer.phone ? <div className="text-gray-600" dir="ltr">{formatTnPhone(inv.customer.phone)}</div> : null}
        </section>

        <table className="mt-8 w-full">
          <thead>
            <tr className="border-b-2 border-gray-800 text-xs uppercase">
              <th className="py-2 text-start">{t("inv.designation")}</th>
              <th className="py-2 text-end">{t("common.quantity")}</th>
              <th className="py-2 text-end">{t("inv.unitPrice")}</th>
              <th className="py-2 text-end">{t("inv.vat")}</th>
              <th className="py-2 text-end">{t("inv.totalHt")}</th>
              <th className="py-2 text-end">{t("inv.totalTtc")}</th>
            </tr>
          </thead>
          <tbody>
            {inv.lines.map((l, i) => (
              <tr key={i} className="border-b border-gray-100">
                <td className="py-2">
                  {l.name}
                  {l.reference ? <span className="text-xs text-gray-400"> · {l.reference}</span> : null}
                </td>
                <td className="py-2 text-end tabular-nums">{l.quantity}</td>
                <td className="py-2 text-end tabular-nums">{m(Number(l.unit_price))}</td>
                <td className="py-2 text-end tabular-nums">{Number(l.vat_rate)} %</td>
                <td className="py-2 text-end tabular-nums">{m(Number(l.total_ht))}</td>
                <td className="py-2 text-end tabular-nums">{m(Number(l.total_ttc))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row">
          <table className="h-fit self-start text-xs sm:w-1/2">
            <thead>
              <tr className="text-gray-500">
                <th className="py-1 text-start">{t("inv.rate")}</th>
                <th className="py-1 text-end">{t("inv.base")}</th>
                <th className="py-1 text-end">{t("inv.vat")}</th>
              </tr>
            </thead>
            <tbody>
              {inv.vat_breakdown.map((b) => (
                <tr key={b.rate}>
                  <td className="py-1">{Number(b.rate)} %</td>
                  <td className="py-1 text-end tabular-nums">{m(Number(b.base))}</td>
                  <td className="py-1 text-end tabular-nums">{m(Number(b.vat))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="space-y-1 sm:w-1/2">
            <div className="flex justify-between"><dt>{t("inv.totalHt")}</dt><dd className="tabular-nums">{m(Number(inv.total_ht))}</dd></div>
            <div className="flex justify-between"><dt>{t("inv.totalVat")}</dt><dd className="tabular-nums">{m(Number(inv.total_vat))}</dd></div>
            <div className="flex justify-between"><dt>{t("inv.totalTtc")}</dt><dd className="tabular-nums">{m(Number(inv.total_ttc))}</dd></div>
            <div className="flex justify-between"><dt>{t("inv.timbre")}</dt><dd className="tabular-nums">{m(Number(inv.timbre_fiscal))}</dd></div>
            <div className="flex justify-between border-t-2 border-gray-800 pt-2 text-base font-bold"><dt>{t("inv.netToPay")}</dt><dd className="tabular-nums">{m(Number(inv.net_to_pay))}</dd></div>
          </dl>
        </div>
      </article>
    </div>
  );
};

export default InvoiceView;
