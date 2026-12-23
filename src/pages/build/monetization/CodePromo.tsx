import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useDeletePromoCode, usePromoCodes, useSavePromoCode, useTogglePromoCode } from "../../../hooks/useCommerce";
import { useMoney } from "../../../hooks/useMoney";
import { useI18n } from "../../../i18n/context";
import { useToast } from "../../../components/toastContext";
import { Card, EmptyState, ErrorBanner, Field, PageHeader, Spinner, Toggle } from "../../../components/ui";
import { Modal } from "../../../components/common/Modal";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { parseMoney } from "../../../lib/money";
import type { PromoCode } from "../../../models/ShopModels";

function PromoModal({ open, onClose, editing }: { open: boolean; onClose: () => void; editing: PromoCode | null }) {
  const { t } = useI18n();
  const toast = useToast();
  const save = useSavePromoCode();
  const [code, setCode] = useState("");
  const [type, setType] = useState<"PERCENT" | "AMOUNT">("PERCENT");
  const [value, setValue] = useState("");
  const [minOrder, setMinOrder] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setCode(editing?.code ?? "");
    setType(editing?.type ?? "PERCENT");
    setValue(editing ? String(editing.value) : "");
    setMinOrder(editing && editing.min_order ? String(editing.min_order) : "");
    setMaxUses(editing?.max_uses ? String(editing.max_uses) : "");
    setStartsAt(editing?.starts_at?.slice(0, 10) ?? "");
    setEndsAt(editing?.ends_at?.slice(0, 10) ?? "");
    setError("");
  }, [open, editing]);

  const submit = async () => {
    setError("");
    const v = parseMoney(value);
    const min = minOrder ? parseMoney(minOrder) : 0;
    if (!/^[A-Za-z0-9_-]{3,30}$/.test(code.trim())) return setError(`${t("promo.code")}: A-Z, 0-9, 3-30`);
    if (v === null || v <= 0 || (type === "PERCENT" && v > 100)) return setError(`${t("promo.value")} ?`);
    if (min === null) return setError(`${t("promo.minOrder")} ?`);
    try {
      await save.mutateAsync({
        id: editing?.id,
        input: {
          code,
          type,
          value: v,
          min_order: min,
          max_uses: maxUses ? Math.max(1, parseInt(maxUses, 10)) : null,
          starts_at: startsAt ? new Date(`${startsAt}T00:00:00`).toISOString() : null,
          ends_at: endsAt ? new Date(`${endsAt}T23:59:59`).toISOString() : null,
          active: editing?.active ?? true,
        },
      });
      toast.show(t("common.saved"));
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("common.error"));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? editing.code : t("promo.title")}
      footer={
        <>
          <button className="secondary-button" onClick={onClose}>{t("common.cancel")}</button>
          <button className="main-button btn-disabled" disabled={save.isPending} onClick={submit}>{t("common.save")}</button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {error ? <p className="rounded bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-2">{error}</p> : null}
        <Field label={t("promo.code")} htmlFor="pc" className="sm:col-span-2">
          <input id="pc" className="main-input uppercase" placeholder="RAMADAN10" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        </Field>
        <Field label={t("promo.type")} htmlFor="pt">
          <select id="pt" className="main-input" value={type} onChange={(e) => setType(e.target.value as "PERCENT" | "AMOUNT")}>
            <option value="PERCENT">{t("promo.percent")} (%)</option>
            <option value="AMOUNT">{t("promo.amount")} (DT)</option>
          </select>
        </Field>
        <Field label={t("promo.value")} htmlFor="pv">
          <input id="pv" className="main-input" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
        <Field label={t("promo.minOrder")} htmlFor="pm" hint={t("common.optional")}>
          <input id="pm" className="main-input" inputMode="decimal" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} />
        </Field>
        <Field label={t("promo.maxUses")} htmlFor="pu" hint={t("common.optional")}>
          <input id="pu" type="number" min={1} className="main-input" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} />
        </Field>
        <Field label={t("promo.startsAt")} htmlFor="ps"><input id="ps" type="date" className="main-input" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></Field>
        <Field label={t("promo.endsAt")} htmlFor="pe"><input id="pe" type="date" className="main-input" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

const CodePromo = () => {
  const { t, lang } = useI18n();
  const money = useMoney();
  const toast = useToast();
  const { data = [], isLoading, error, refetch } = usePromoCodes();
  const toggle = useTogglePromoCode();
  const del = useDeletePromoCode();
  const [editing, setEditing] = useState<PromoCode | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<PromoCode | null>(null);
  const locale = lang === "ar" ? "ar-TN" : lang === "en" ? "en-GB" : "fr-TN";
  const d = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(locale) : "—");

  return (
    <div>
      <PageHeader
        title={t("promo.title")}
        subtitle={t("promo.subtitle")}
        actions={
          <button className="main-button inline-flex items-center gap-2" onClick={() => { setEditing(null); setOpen(true); }}>
            <Plus className="h-4 w-4" /> {t("common.create")}
          </button>
        }
      />
      <ErrorBanner error={error} onRetry={() => refetch()} />
      <Card padded={false}>
        {isLoading ? (
          <div className="p-6"><Spinner /></div>
        ) : data.length === 0 ? (
          <EmptyState title={t("promo.none")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-2 text-start">{t("promo.code")}</th>
                  <th className="px-4 py-2 text-start">{t("promo.value")}</th>
                  <th className="px-4 py-2 text-start">{t("promo.minOrder")}</th>
                  <th className="px-4 py-2 text-start">{t("promo.used")}</th>
                  <th className="px-4 py-2 text-start">{t("promo.startsAt")} → {t("promo.endsAt")}</th>
                  <th className="px-4 py-2 text-start">{t("common.active")}</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <button className="font-mono font-medium text-main hover:underline" onClick={() => { setEditing(p); setOpen(true); }}>{p.code}</button>
                    </td>
                    <td className="px-4 py-3">{p.type === "PERCENT" ? `${p.value} %` : money(p.value)}</td>
                    <td className="px-4 py-3">{p.min_order ? money(p.min_order) : "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{p.used_count}{p.max_uses ? ` / ${p.max_uses}` : ""}</td>
                    <td className="px-4 py-3 text-gray-500">{d(p.starts_at)} → {d(p.ends_at)}</td>
                    <td className="px-4 py-3">
                      <Toggle
                        checked={p.active}
                        onChange={async (v) => {
                          try { await toggle.mutateAsync({ id: p.id, active: v }); } catch (e) { toast.show(e instanceof Error ? e.message : t("common.error"), "error"); }
                        }}
                      />
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button className="icon-button" aria-label={t("common.delete")} onClick={() => setDeleting(p)}><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <PromoModal open={open} onClose={() => setOpen(false)} editing={editing} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`${t("common.delete")} ${deleting?.code ?? ""} ?`}
        confirmLabel={t("common.delete")}
        tone="danger"
        busy={del.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await del.mutateAsync(deleting.id);
          setDeleting(null);
        }}
      />
    </div>
  );
};

export default CodePromo;
