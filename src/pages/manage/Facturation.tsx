import { Link } from "react-router-dom";
import { useInvoices } from "../../hooks/useCommerce";
import useGeneralSettings from "../../hooks/useGeneralSettings";
import { useMoney } from "../../hooks/useMoney";
import { useI18n } from "../../i18n/context";
import { Card, EmptyState, ErrorBanner, PageHeader, Spinner } from "../../components/ui";

const Facturation = () => {
  const { t, lang } = useI18n();
  const money = useMoney();
  const { shop } = useGeneralSettings();
  const { data = [], isLoading, error, refetch } = useInvoices();
  const locale = lang === "ar" ? "ar-TN" : lang === "en" ? "en-GB" : "fr-TN";

  return (
    <div>
      <PageHeader title={t("inv.title")} subtitle={t("inv.subtitle")} />
      {shop && !shop.matricule_fiscal ? (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("inv.missingMf")}{" "}
          <Link to="/settings/payments" className="font-medium underline">
            {t("nav.payments")}
          </Link>
        </div>
      ) : null}
      <ErrorBanner error={error} onRetry={() => refetch()} />
      <Card padded={false}>
        {isLoading ? (
          <div className="p-6"><Spinner /></div>
        ) : data.length === 0 ? (
          <EmptyState title={t("inv.none")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-2 text-start">{t("inv.number")}</th>
                  <th className="px-4 py-2 text-start">{t("inv.date")}</th>
                  <th className="px-4 py-2 text-start">{t("inv.client")}</th>
                  <th className="px-4 py-2 text-end">{t("inv.totalHt")}</th>
                  <th className="px-4 py-2 text-end">{t("inv.totalVat")}</th>
                  <th className="px-4 py-2 text-end">{t("inv.netToPay")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">
                      <Link to={`/invoices/${inv.id}`} className="text-main hover:underline">{inv.number}</Link>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{new Date(inv.issued_at).toLocaleDateString(locale)}</td>
                    <td className="px-4 py-3">{inv.customer.name}</td>
                    <td className="px-4 py-3 text-end tabular-nums">{money(inv.total_ht)}</td>
                    <td className="px-4 py-3 text-end tabular-nums">{money(inv.total_vat)}</td>
                    <td className="px-4 py-3 text-end font-medium tabular-nums">{money(inv.net_to_pay)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Facturation;
