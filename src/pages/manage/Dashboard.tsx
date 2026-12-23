import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Circle, Copy } from "lucide-react";
import { useDashboard } from "../../hooks/useCommerce";
import { useListingsList } from "../../hooks/useListings";
import useGeneralSettings from "../../hooks/useGeneralSettings";
import { useMoney } from "../../hooks/useMoney";
import { useI18n } from "../../i18n/context";
import { governorateName } from "../../lib/tunisia";
import { Card, EmptyState, ErrorBanner, PageHeader, StatCard } from "../../components/ui";
import { useToast } from "../../components/toastContext";
import type { DashboardStats } from "../../models/OrderModels";

const PERIODS = [7, 30, 90];

/** Orders per day: one series, thin bars, hover tooltip, table for screen readers. */
function DailyBars({ data, days }: { data: DashboardStats["by_day"]; days: number }) {
  const { lang, t } = useI18n();
  const money = useMoney();
  const [hover, setHover] = useState<number | null>(null);

  const series = useMemo(() => {
    const byDay = new Map(data.map((d) => [d.day, d]));
    const out: { day: string; orders: number; revenue: number }[] = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      out.push(byDay.get(key) ?? { day: key, orders: 0, revenue: 0 });
    }
    return out;
  }, [data, days]);

  const max = Math.max(1, ...series.map((s) => s.orders));
  const fmtDay = (iso: string) =>
    new Date(iso).toLocaleDateString(lang === "ar" ? "ar-TN" : lang === "en" ? "en-GB" : "fr-TN", { day: "numeric", month: "short" });

  return (
    <div dir="ltr">
      <div className="relative flex h-40 items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
        {series.map((s, i) => (
          <div
            key={s.day}
            className="flex h-full flex-1 items-end"
            onMouseEnter={() => setHover(i)}
            aria-hidden="true"
          >
            <div
              className={`w-full rounded-t-[4px] ${hover === i ? "bg-teal-900" : "bg-main"}`}
              style={{ height: s.orders ? `${Math.max(4, (s.orders / max) * 100)}%` : "2px", opacity: s.orders ? 1 : 0.25 }}
            />
          </div>
        ))}
        {hover !== null ? (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md bg-gray-900 px-2 py-1 text-xs text-white shadow"
            style={{ left: `${((hover + 0.5) / series.length) * 100}%` }}
          >
            <div className="font-medium">{fmtDay(series[hover].day)}</div>
            <div>
              {series[hover].orders} · {money(series[hover].revenue)}
            </div>
          </div>
        ) : null}
      </div>
      <div className="mt-2 flex justify-between text-xs text-gray-400" aria-hidden="true">
        <span>{fmtDay(series[0].day)}</span>
        <span>{fmtDay(series[series.length - 1].day)}</span>
      </div>
      <table className="sr-only">
        <caption>{t("dash.byDay")}</caption>
        <tbody>
          {series.map((s) => (
            <tr key={s.day}>
              <th>{s.day}</th>
              <td>{s.orders}</td>
              <td>{money(s.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BarList({ rows }: { rows: { label: string; value: number; display: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="mb-1 flex justify-between gap-2 text-sm">
            <span className="truncate text-gray-700">{r.label}</span>
            <span className="shrink-0 tabular-nums text-gray-900">{r.display}</span>
          </div>
          <div className="h-2 rounded-full bg-gray-100">
            <div className="h-2 rounded-full bg-main" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const Dashboard = () => {
  const { t, lang } = useI18n();
  const money = useMoney();
  const toast = useToast();
  const { shop } = useGeneralSettings();
  const [days, setDays] = useState(30);
  const { data, isLoading, error, refetch } = useDashboard(days);
  const { data: listings } = useListingsList({ page: 1, limit: 1 });

  const storeUrl = shop ? `${window.location.origin}/s/${shop.slug}` : "";

  const steps = [
    { done: (listings?.total ?? 0) > 0, label: t("dash.step.product"), to: "/products" },
    { done: Boolean(shop?.whatsapp || shop?.phone), label: t("dash.step.contact"), to: "/settings/store" },
    { done: false, label: t("dash.step.delivery"), to: "/settings/delivery" },
    { done: Boolean(shop?.published), label: t("dash.step.publish"), to: "/settings/store" },
  ];
  const showOnboarding = !shop?.published || (listings?.total ?? 0) === 0;

  return (
    <div>
      <PageHeader
        title={t("dash.title")}
        subtitle={t("dash.subtitle", { days })}
        actions={
          <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
            {PERIODS.map((p) => (
              <button
                key={p}
                onClick={() => setDays(p)}
                className={`rounded-md px-3 py-1.5 text-sm ${p === days ? "bg-main text-white" : "text-gray-600 hover:bg-gray-50"}`}
              >
                {p} {t("common.days")}
              </button>
            ))}
          </div>
        }
      />

      <ErrorBanner error={error} onRetry={() => refetch()} />

      {showOnboarding && shop ? (
        <Card title={t("dash.gettingStarted")} className="mb-6">
          <div className="grid gap-6 md:grid-cols-2">
            <ul className="space-y-2">
              {steps.map((s) => (
                <li key={s.label}>
                  <Link to={s.to} className="flex items-center gap-2 text-sm hover:text-main">
                    {s.done ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4 text-gray-300" />}
                    <span className={s.done ? "text-gray-400 line-through" : "text-gray-800"}>{s.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div>
              <div className="form-label mb-1">{t("dash.shareLink")}</div>
              <div className="flex gap-2">
                <input readOnly className="main-input" value={storeUrl} dir="ltr" />
                <button
                  className="icon-button"
                  aria-label={t("common.copy")}
                  onClick={() => {
                    void navigator.clipboard.writeText(storeUrl);
                    toast.show(t("common.copied"));
                  }}
                >
                  <Copy className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={t("dash.orders")} value={isLoading ? "…" : data?.orders ?? 0} />
        <StatCard label={t("dash.revenue")} value={isLoading ? "…" : money(data?.revenue)} tone="good" />
        <StatCard label={t("dash.toConfirm")} value={isLoading ? "…" : data?.to_confirm ?? 0} tone={(data?.to_confirm ?? 0) > 0 ? "warn" : "default"} />
        <StatCard label={t("dash.cashToCollect")} value={isLoading ? "…" : money(data?.cash_to_collect)} hint={`${t("dash.inDelivery")}: ${data?.in_delivery ?? 0}`} />
        <StatCard label={t("dash.avgBasket")} value={isLoading ? "…" : money(data?.average_basket)} />
        <StatCard label={t("dash.returnRate")} value={isLoading ? "…" : `${data?.return_rate ?? 0} %`} tone={(data?.return_rate ?? 0) > 20 ? "warn" : "default"} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title={t("dash.byDay")} className="lg:col-span-2">
          {data && data.orders > 0 ? <DailyBars data={data.by_day} days={days} /> : <EmptyState title={t("dash.noData")} />}
        </Card>
        <Card title={t("dash.topProducts")}>
          {data?.top_products.length ? (
            <BarList rows={data.top_products.map((p) => ({ label: p.name, value: Number(p.quantity), display: `${p.quantity}` }))} />
          ) : (
            <EmptyState title={t("dash.noData")} />
          )}
        </Card>
        <Card title={t("dash.byGovernorate")}>
          {data?.by_governorate.length ? (
            <BarList rows={data.by_governorate.map((g) => ({ label: governorateName(g.governorate, lang), value: g.orders, display: `${g.orders}` }))} />
          ) : (
            <EmptyState title={t("dash.noData")} />
          )}
        </Card>
        <Card title={t("dash.lowStock")} className="lg:col-span-2">
          {data?.low_stock.length ? (
            <ul className="divide-y divide-gray-100">
              {data.low_stock.map((p) => (
                <li key={p.id} className="flex justify-between py-2 text-sm">
                  <span>{p.name}</span>
                  <span className={p.stock === 0 ? "font-medium text-rose-600" : "text-amber-600"}>{p.stock}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t("common.empty")} />
          )}
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
