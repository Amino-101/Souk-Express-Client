import { useEffect, useMemo, useState } from "react";
import { useDeliveryZones, useSaveDeliveryZones } from "../../hooks/useCommerce";
import { useI18n } from "../../i18n/context";
import { useToast } from "../../components/toastContext";
import { Card, ErrorBanner, PageHeader, Spinner, Toggle } from "../../components/ui";
import { GOVERNORATES } from "../../lib/tunisia";
import { parseMoney } from "../../lib/money";
import type { DeliveryZone } from "../../models/ShopModels";

type Row = DeliveryZone & { feeText: string; freeText: string };

const fmt3 = (n: number | null) => (n === null ? "" : n.toFixed(3));

const Delivery = () => {
  const { t, lang } = useI18n();
  const toast = useToast();
  const { data, isLoading, error, refetch } = useDeliveryZones();
  const save = useSaveDeliveryZones();
  const [rows, setRows] = useState<Row[]>([]);
  const [bulkFee, setBulkFee] = useState("");

  const order = useMemo(() => new Map(GOVERNORATES.map((g, i) => [g.code, i])), []);

  useEffect(() => {
    if (data) {
      setRows(
        [...data]
          .sort((a, b) => (order.get(a.governorate) ?? 0) - (order.get(b.governorate) ?? 0))
          .map((z) => ({ ...z, feeText: fmt3(z.fee), freeText: fmt3(z.free_over) }))
      );
    }
  }, [data, order]);

  const set = (code: string, patch: Partial<Row>) =>
    setRows((xs) => xs.map((r) => (r.governorate === code ? { ...r, ...patch } : r)));

  const invalid = rows.some((r) => parseMoney(r.feeText) === null || (r.freeText !== "" && parseMoney(r.freeText) === null));

  const submit = async () => {
    try {
      await save.mutateAsync(
        rows.map((r) => ({
          shop_id: r.shop_id,
          governorate: r.governorate,
          enabled: r.enabled,
          eta: r.eta,
          fee: parseMoney(r.feeText) ?? 0,
          free_over: r.freeText === "" ? null : parseMoney(r.freeText),
        }))
      );
      toast.show(t("common.saved"));
    } catch (e) {
      toast.show(e instanceof Error ? e.message : t("common.error"), "error");
    }
  };

  const name = (code: string) => {
    const g = GOVERNORATES.find((x) => x.code === code);
    return g ? (lang === "ar" ? g.ar : g.fr) : code;
  };

  return (
    <div>
      <PageHeader
        title={t("del.title")}
        subtitle={t("del.subtitle")}
        actions={
          <button className="main-button btn-disabled" disabled={save.isPending || invalid || !rows.length} onClick={submit}>
            {save.isPending ? t("common.saving") : t("common.save")}
          </button>
        }
      />
      <ErrorBanner error={error} onRetry={() => refetch()} />

      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1">
            <span className="form-label">{t("del.allFee")}</span>
            <input className="main-input w-40" inputMode="decimal" placeholder="7,000" value={bulkFee} onChange={(e) => setBulkFee(e.target.value)} />
          </label>
          <button
            className="secondary-button"
            disabled={parseMoney(bulkFee) === null}
            onClick={() => setRows((xs) => xs.map((r) => ({ ...r, feeText: fmt3(parseMoney(bulkFee)) })))}
          >
            {t("del.applyAll")}
          </button>
        </div>
      </Card>

      <Card padded={false}>
        {isLoading ? (
          <div className="p-6"><Spinner /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-2 text-start">{t("common.governorate")}</th>
                  <th className="px-4 py-2 text-start">{t("common.enabled")}</th>
                  <th className="px-4 py-2 text-start">{t("del.fee")} (DT)</th>
                  <th className="px-4 py-2 text-start">{t("del.freeOver")} (DT)</th>
                  <th className="px-4 py-2 text-start">{t("del.eta")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r) => (
                  <tr key={r.governorate} className={r.enabled ? "" : "bg-gray-50 text-gray-400"}>
                    <td className="px-4 py-2 font-medium">{name(r.governorate)}</td>
                    <td className="px-4 py-2">
                      <Toggle checked={r.enabled} onChange={(v) => set(r.governorate, { enabled: v })} />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        className={`main-input w-28 ${parseMoney(r.feeText) === null ? "border-rose-400" : ""}`}
                        inputMode="decimal"
                        value={r.feeText}
                        disabled={!r.enabled}
                        onChange={(e) => set(r.governorate, { feeText: e.target.value })}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        className="main-input w-28"
                        inputMode="decimal"
                        placeholder="—"
                        value={r.freeText}
                        disabled={!r.enabled}
                        onChange={(e) => set(r.governorate, { freeText: e.target.value })}
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input className="main-input w-28" value={r.eta} disabled={!r.enabled} onChange={(e) => set(r.governorate, { eta: e.target.value })} />
                    </td>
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

export default Delivery;
