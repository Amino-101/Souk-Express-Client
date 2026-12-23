import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Modal } from "../../components/common/Modal";
import { ImageUploader } from "../../components/ImageUploader";
import { Field, Spinner, Toggle } from "../../components/ui";
import { useCreateListing, useUpdateListing } from "../../hooks/useListings";
import { useEffectiveBlueprint } from "../../hooks/useListingBlueprint";
import { useCategoriesList } from "../../hooks/useCategories";
import useGeneralSettings from "../../hooks/useGeneralSettings";
import { useI18n } from "../../i18n/context";
import { useToast } from "../../components/toastContext";
import { parseMoney } from "../../lib/money";
import { VAT_RATES } from "../../lib/tunisia";
import type { Availability, CreateListingPayload, CustomField, Discount, Listing, ListingImage } from "../../models/ListingModels";
import type { EffectiveCustomField } from "../../models/BlueprintModels";

const AVAILABILITIES: Availability[] = ["available", "out_of_stock", "coming_soon"];

type Form = {
  name: string;
  reference: string;
  description: string;
  price: string;
  stock: string;
  availability: Availability;
  visible: boolean;
  categories: string[];
  images: ListingImage[];
  discountType: "" | "PERCENT" | "AMOUNT";
  discountValue: string;
  discountStart: string;
  discountEnd: string;
  vatRate: string; // "" = shop default
  custom: Record<string, string>;
};

const fmt3 = (n: number) => (Number.isFinite(n) ? n.toFixed(3) : "");

function customToText(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function textToCustom(type: EffectiveCustomField["type"], raw: string): unknown {
  if (raw === "") return type === "boolean" ? null : "";
  if (type === "number") return Number(raw.replace(",", "."));
  if (type === "boolean") return raw === "true";
  if (type === "json") {
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }
  return raw;
}

export function ProductForm({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: Listing }) {
  const { t } = useI18n();
  const toast = useToast();
  const { shop } = useGeneralSettings();
  const { data: eff, isLoading } = useEffectiveBlueprint();
  const { data: categories = [] } = useCategoriesList();
  const createM = useCreateListing();
  const updateM = useUpdateListing();
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState("");

  const shows = useMemo(() => new Set(eff?.visibleCoreFields ?? []), [eff]);
  const customDefs = useMemo(() => eff?.customFields ?? [], [eff]);
  const allowDiscounts = eff?.blueprint.allowDiscounts ?? true;

  useEffect(() => {
    if (!open || !eff) return;
    const values = new Map((editing?.customFields ?? eff.formDefaults.customFields ?? []).map((c) => [c.key, c.value]));
    setForm({
      name: editing?.name ?? "",
      reference: editing?.reference ?? "",
      description: editing?.description ?? "",
      price: editing ? fmt3(editing.price) : "",
      stock: editing?.stock === null || editing?.stock === undefined ? "" : String(editing.stock),
      availability: editing?.availability ?? eff.formDefaults.availability ?? "available",
      visible: editing?.visible ?? true,
      categories: editing?.categories ?? [],
      images: editing?.images ?? [],
      discountType: editing?.discount?.type ?? "",
      discountValue: editing?.discount ? String(editing.discount.value) : "",
      discountStart: editing?.discount?.startsAt?.slice(0, 10) ?? "",
      discountEnd: editing?.discount?.endsAt?.slice(0, 10) ?? "",
      vatRate: editing?.vatRate === null || editing?.vatRate === undefined ? "" : String(editing.vatRate),
      custom: Object.fromEntries(customDefs.map((c) => [c.key, customToText(values.has(c.key) ? values.get(c.key) : c.value)])),
    });
    setError("");
  }, [open, eff, editing, customDefs]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const submit = async () => {
    if (!form) return;
    setError("");
    const price = parseMoney(form.price);
    if (!form.name.trim()) return setError(t("prod.errName"));
    if (price === null) return setError(t("prod.errPrice"));
    if (form.stock.trim() && !/^\d+$/.test(form.stock.trim())) return setError(t("prod.errStock"));

    let discount: Discount | null = null;
    if (allowDiscounts && shows.has("discount") && form.discountType) {
      const v = parseMoney(form.discountValue);
      if (v === null || v <= 0 || (form.discountType === "PERCENT" && v >= 100) || (form.discountType === "AMOUNT" && v >= price)) {
        return setError(t("prod.errDiscount"));
      }
      discount = {
        type: form.discountType,
        value: v,
        ...(form.discountStart ? { startsAt: new Date(`${form.discountStart}T00:00:00`).toISOString() } : {}),
        ...(form.discountEnd ? { endsAt: new Date(`${form.discountEnd}T23:59:59`).toISOString() } : {}),
      };
    }

    const customFields: CustomField[] = [];
    for (const c of customDefs) {
      const raw = (form.custom[c.key] ?? "").trim();
      if (c.required && raw === "") return setError(t("prod.errRequired", { name: c.key }));
      if (c.type === "number" && raw && Number.isNaN(Number(raw.replace(",", ".")))) return setError(t("prod.errNumber", { name: c.key }));
      customFields.push({ key: c.key, type: c.type, unit: c.unit, options: c.options, scope: c.scope, required: c.required, value: textToCustom(c.type, raw) });
    }

    const payload: CreateListingPayload = {
      name: form.name.trim(),
      reference: form.reference.trim(),
      price,
      stock: form.stock.trim() === "" ? null : parseInt(form.stock, 10),
      availability: form.availability,
      visible: form.visible,
      vatRate: form.vatRate === "" ? null : Number(form.vatRate),
      customFields,
      ...(shows.has("description") ? { description: form.description } : {}),
      ...(shows.has("categories") ? { categories: form.categories } : {}),
      ...(shows.has("images") ? { images: form.images } : {}),
      ...(allowDiscounts && shows.has("discount") ? { discount: discount as Discount } : {}),
    };

    try {
      if (editing) await updateM.mutateAsync({ id: editing.id, patch: payload });
      else await createM.mutateAsync(payload);
      toast.show(t("common.saved"));
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("common.error"));
    }
  };

  const busy = createM.isPending || updateM.isPending;

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      title={editing ? editing.name : t("prod.new")}
      size="lg"
      footer={
        <>
          <button className="secondary-button" onClick={onClose} disabled={busy}>{t("common.cancel")}</button>
          <button className="main-button btn-disabled" onClick={submit} disabled={busy || !form}>{busy ? t("common.saving") : t("common.save")}</button>
        </>
      }
    >
      {isLoading || !form ? (
        <Spinner />
      ) : (
        <div className="max-h-[70vh] space-y-6 overflow-y-auto pe-1">
          {error ? <p className="rounded bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}

          <section className="grid gap-4 sm:grid-cols-2">
            <Field label={`${t("prod.name")} *`} htmlFor="pn" className="sm:col-span-2">
              <input id="pn" className="main-input" maxLength={200} value={form.name} onChange={(e) => set("name", e.target.value)} />
            </Field>
            <Field label={`${t("prod.price")} (DT) *`} htmlFor="pp">
              <input id="pp" className="main-input" inputMode="decimal" placeholder="12,500" value={form.price} onChange={(e) => set("price", e.target.value)} />
            </Field>
            <Field label={t("prod.stock")} htmlFor="ps" hint={t("prod.stockHint")}>
              <input id="ps" className="main-input" inputMode="numeric" placeholder="—" value={form.stock} onChange={(e) => set("stock", e.target.value)} />
            </Field>
            <Field label={t("prod.availability")} htmlFor="pa">
              <select id="pa" className="main-input" value={form.availability} onChange={(e) => set("availability", e.target.value as Availability)}>
                {AVAILABILITIES.map((a) => <option key={a} value={a}>{t(`avail.${a}`)}</option>)}
              </select>
            </Field>
            <Field label={t("prod.reference")} htmlFor="pr" hint={t("prod.referenceHint")}>
              <input id="pr" dir="ltr" className="main-input" placeholder="Auto" value={form.reference} onChange={(e) => set("reference", e.target.value)} />
            </Field>
            {shop?.vat_registered ? (
              <Field label={t("pay.vatRate")} htmlFor="pv">
                <select id="pv" className="main-input" value={form.vatRate} onChange={(e) => set("vatRate", e.target.value)}>
                  <option value="">{t("prod.vatDefault", { rate: shop.default_vat_rate })}</option>
                  {VAT_RATES.map((r) => <option key={r} value={r}>{r} %</option>)}
                </select>
              </Field>
            ) : null}
            <div className="flex items-end pb-2">
              <Toggle checked={form.visible} onChange={(v) => set("visible", v)} label={t("prod.visible")} />
            </div>
          </section>

          {shows.has("images") ? (
            <section>
              <div className="form-label mb-2">{t("fld.core.images")}</div>
              <ImageUploader value={form.images} onChange={(imgs) => set("images", imgs)} />
            </section>
          ) : null}

          {shows.has("description") ? (
            <Field label={t("fld.core.description")} htmlFor="pd">
              <textarea id="pd" rows={4} className="main-input" value={form.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
          ) : null}

          {shows.has("categories") ? (
            <section>
              <div className="form-label mb-2">{t("fld.core.categories")}</div>
              {categories.length === 0 ? (
                <p className="text-sm text-gray-500">{t("cat.none")}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => {
                    const on = form.categories.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => set("categories", on ? form.categories.filter((x) => x !== c.id) : [...form.categories, c.id])}
                        className={clsx("rounded-full border px-3 py-1 text-sm", on ? "border-main bg-main text-white" : "border-gray-200 bg-white text-gray-700")}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ) : null}

          {allowDiscounts && shows.has("discount") ? (
            <section className="rounded-lg border border-gray-200 p-4">
              <div className="form-label mb-3">{t("fld.core.discount")}</div>
              <div className="grid gap-3 sm:grid-cols-4">
                <select aria-label={t("promo.type")} className={clsx("main-input", !form.discountType && "sm:col-span-2")} value={form.discountType} onChange={(e) => set("discountType", e.target.value as Form["discountType"])}>
                  <option value="">{t("prod.noDiscount")}</option>
                  <option value="PERCENT">{t("promo.percent")} (%)</option>
                  <option value="AMOUNT">{t("promo.amount")} (DT)</option>
                </select>
                {form.discountType ? (
                  <>
                    <input aria-label={t("promo.value")} className="main-input" inputMode="decimal" placeholder={form.discountType === "PERCENT" ? "10" : "2,000"} value={form.discountValue} onChange={(e) => set("discountValue", e.target.value)} />
                    <input aria-label={t("promo.startsAt")} type="date" className="main-input" value={form.discountStart} onChange={(e) => set("discountStart", e.target.value)} />
                    <input aria-label={t("promo.endsAt")} type="date" className="main-input" value={form.discountEnd} onChange={(e) => set("discountEnd", e.target.value)} />
                  </>
                ) : null}
              </div>
            </section>
          ) : null}

          {customDefs.length ? (
            <section className="grid gap-4 sm:grid-cols-2">
              {customDefs.map((c) => {
                const id = `cf-${c.key}`;
                const v = form.custom[c.key] ?? "";
                const setV = (x: string) => set("custom", { ...form.custom, [c.key]: x });
                return (
                  <Field key={c.key} label={`${c.key}${c.unit ? ` (${c.unit})` : ""}${c.required ? " *" : ""}`} htmlFor={id}>
                    {c.type === "boolean" ? (
                      <select id={id} className="main-input" value={v} onChange={(e) => setV(e.target.value)}>
                        <option value="">—</option>
                        <option value="true">{t("common.yes")}</option>
                        <option value="false">{t("common.no")}</option>
                      </select>
                    ) : c.type === "enum" ? (
                      <select id={id} className="main-input" value={v} onChange={(e) => setV(e.target.value)}>
                        <option value="">—</option>
                        {c.options.map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : c.type === "json" ? (
                      <textarea id={id} rows={2} dir="ltr" className="main-input font-mono text-xs" value={v} onChange={(e) => setV(e.target.value)} />
                    ) : (
                      <input id={id} className="main-input" type={c.type === "date" ? "date" : "text"} inputMode={c.type === "number" ? "decimal" : undefined} value={v} onChange={(e) => setV(e.target.value)} />
                    )}
                  </Field>
                );
              })}
            </section>
          ) : null}
        </div>
      )}
    </Modal>
  );
}
