import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  useBlueprint,
  usePatchHiddenFields,
  useCreateCustomField,
  useUpdateCustomField,
  useDeleteCustomField,
  useUpsertBlueprint,
} from "../../../hooks/useListingBlueprint";
import { Modal } from "../../../components/common/Modal";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { Card, EmptyState, ErrorBanner, Field, PageHeader, Spinner, Toggle } from "../../../components/ui";
import { useI18n } from "../../../i18n/context";
import { useToast } from "../../../components/toastContext";
import type { Availability, CustomFieldType, DefaultCustomField, HideableField } from "../../../models/BlueprintModels";

/** Fields a shop may hide from its product form. Price and availability stay: checkout needs them. */
const OPTIONAL_FIELDS: HideableField[] = ["description", "categories", "images", "discount"];
const TYPES: CustomFieldType[] = ["string", "number", "boolean", "enum", "date"];
const AVAILABILITIES: Availability[] = ["available", "out_of_stock", "coming_soon"];

type Draft = { key: string; type: CustomFieldType; unit: string; required: boolean; options: string; def: string };
const EMPTY: Draft = { key: "", type: "string", unit: "", required: false, options: "", def: "" };

function parseDefault(type: CustomFieldType, raw: string): unknown {
  if (raw === "") return "";
  if (type === "number") return Number(raw.replace(",", "."));
  if (type === "boolean") return raw === "true";
  return raw;
}

const Fields = () => {
  const { t } = useI18n();
  const toast = useToast();
  const bpQ = useBlueprint();
  const patchHidden = usePatchHiddenFields();
  const upsertBp = useUpsertBlueprint();
  const createField = useCreateCustomField();
  const updateField = useUpdateCustomField();
  const deleteField = useDeleteCustomField();
  const bp = bpQ.data;

  const [defaultAvailability, setDefaultAvailability] = useState<Availability>("available");
  const [allowDiscounts, setAllowDiscounts] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [formError, setFormError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (bp) {
      setDefaultAvailability(bp.defaultAvailability);
      setAllowDiscounts(bp.allowDiscounts);
    }
  }, [bp]);

  const hidden = useMemo(() => new Set<HideableField>(bp?.hiddenFields ?? []), [bp]);
  const fail = (e: unknown) => toast.show(e instanceof Error ? e.message : t("common.error"), "error");

  const openCreate = () => {
    setEditingKey(null);
    setDraft(EMPTY);
    setFormError("");
    setOpen(true);
  };
  const openEdit = (f: DefaultCustomField) => {
    setEditingKey(f.key);
    setDraft({
      key: f.key,
      type: f.type,
      unit: f.unit || "",
      required: Boolean(f.required),
      options: (f.options || []).join("\n"),
      def: f.defaultValue === null || f.defaultValue === undefined ? "" : typeof f.defaultValue === "object" ? JSON.stringify(f.defaultValue) : String(f.defaultValue),
    });
    setFormError("");
    setOpen(true);
  };

  const submit = async () => {
    const key = draft.key.trim();
    const options = draft.options.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
    if (!key) return setFormError(t("fld.nameRequired"));
    if (!editingKey && bp?.defaultCustomFields.some((f) => f.key.toLowerCase() === key.toLowerCase())) return setFormError(t("fld.exists"));
    if (draft.type === "enum" && options.length === 0) return setFormError(t("fld.optionsRequired"));
    if (draft.type === "number" && draft.def && Number.isNaN(Number(draft.def.replace(",", ".")))) return setFormError(t("fld.badNumber"));

    const existing = bp?.defaultCustomFields.find((f) => f.key === editingKey);
    const payload: DefaultCustomField = {
      key,
      type: draft.type,
      unit: draft.unit.trim(),
      required: draft.required,
      options: draft.type === "enum" ? options : [],
      defaultValue: parseDefault(draft.type, draft.def),
      scope: existing?.scope ?? "product",
    };
    try {
      if (editingKey) {
        const { key: _ignored, ...patch } = payload;
        void _ignored;
        await updateField.mutateAsync({ key: editingKey, patch });
      } else {
        await createField.mutateAsync(payload);
      }
      setOpen(false);
      toast.show(t("common.saved"));
    } catch (e) {
      setFormError(e instanceof Error ? e.message : t("common.error"));
    }
  };

  if (bpQ.isLoading) return <Spinner />;

  return (
    <div>
      <PageHeader title={t("fld.title")} subtitle={t("fld.subtitle")} />
      <ErrorBanner error={bpQ.error} onRetry={() => bpQ.refetch()} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("fld.formTitle")} subtitle={t("fld.formHint")}>
          <div className="space-y-4">
            {OPTIONAL_FIELDS.map((f) => (
              <Toggle
                key={f}
                checked={!hidden.has(f)}
                disabled={patchHidden.isPending}
                label={t(`fld.core.${f}`)}
                onChange={(show) =>
                  patchHidden.mutate(show ? { remove: [f] } : { add: [f] }, { onError: fail })
                }
              />
            ))}
          </div>
        </Card>

        <Card title={t("fld.defaultsTitle")}>
          <div className="space-y-4">
            <Field label={t("fld.defaultAvailability")} htmlFor="avail" hint={t("fld.defaultAvailabilityHint")}>
              <select id="avail" className="main-input" value={defaultAvailability} onChange={(e) => setDefaultAvailability(e.target.value as Availability)}>
                {AVAILABILITIES.map((a) => <option key={a} value={a}>{t(`avail.${a}`)}</option>)}
              </select>
            </Field>
            <Toggle checked={allowDiscounts} onChange={setAllowDiscounts} label={t("fld.allowDiscounts")} hint={t("fld.allowDiscountsHint")} />
            <div className="flex justify-end">
              <button
                className="main-button btn-disabled"
                disabled={upsertBp.isPending}
                onClick={() =>
                  upsertBp.mutate(
                    { defaultAvailability, allowDiscounts },
                    { onSuccess: () => toast.show(t("common.saved")), onError: fail }
                  )
                }
              >
                {upsertBp.isPending ? t("common.saving") : t("common.save")}
              </button>
            </div>
          </div>
        </Card>
      </div>

      <Card
        className="mt-6"
        title={t("fld.customTitle")}
        subtitle={t("fld.customHint")}
        actions={
          <button className="main-button inline-flex items-center gap-1" onClick={openCreate}>
            <Plus className="h-4 w-4" /> {t("common.add")}
          </button>
        }
      >
        {(bp?.defaultCustomFields ?? []).length === 0 ? (
          <EmptyState title={t("fld.none")}>{t("fld.noneHint")}</EmptyState>
        ) : (
          <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {bp!.defaultCustomFields.map((f) => (
              <li key={f.key} className="flex items-center gap-3 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{f.key}</span>
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">{t(`fld.type.${f.type}`)}</span>
                    {f.required ? <span className="rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-700">{t("fld.required")}</span> : null}
                    {f.unit ? <span className="text-xs text-gray-500">({f.unit})</span> : null}
                  </div>
                  {f.type === "enum" && f.options?.length ? <div className="mt-0.5 truncate text-xs text-gray-500">{f.options.join(" · ")}</div> : null}
                </div>
                <button className="icon-button" aria-label={t("common.edit")} onClick={() => openEdit(f)}><Pencil className="h-4 w-4" /></button>
                <button className="icon-button hover:text-rose-600" aria-label={t("common.delete")} onClick={() => setDeleting(f.key)}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editingKey ? editingKey : t("fld.addTitle")}
        size="sm"
        footer={
          <>
            <button className="secondary-button" onClick={() => setOpen(false)}>{t("common.cancel")}</button>
            <button className="main-button btn-disabled" disabled={createField.isPending || updateField.isPending} onClick={submit}>{t("common.save")}</button>
          </>
        }
      >
        <div className="space-y-4">
          {formError ? <p className="rounded bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p> : null}
          <Field label={t("fld.name")} htmlFor="fk" hint={editingKey ? t("fld.nameLocked") : undefined}>
            <input id="fk" className="main-input" placeholder={t("fld.namePlaceholder")} disabled={Boolean(editingKey)} value={draft.key} onChange={(e) => setDraft({ ...draft, key: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("fld.typeLabel")} htmlFor="ft">
              <select id="ft" className="main-input" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as CustomFieldType, def: "" })}>
                {TYPES.map((x) => <option key={x} value={x}>{t(`fld.type.${x}`)}</option>)}
                {!TYPES.includes(draft.type) ? <option value={draft.type}>{draft.type}</option> : null}
              </select>
            </Field>
            <Field label={t("fld.unit")} htmlFor="fu" hint={t("common.optional")}>
              <input id="fu" className="main-input" placeholder="kg, ml, cm…" value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })} />
            </Field>
          </div>
          {draft.type === "enum" ? (
            <Field label={t("fld.options")} htmlFor="fo" hint={t("fld.optionsHint")}>
              <textarea id="fo" rows={4} className="main-input" placeholder={"S\nM\nL\nXL"} value={draft.options} onChange={(e) => setDraft({ ...draft, options: e.target.value })} />
            </Field>
          ) : null}
          <Field label={t("fld.default")} htmlFor="fd" hint={t("common.optional")}>
            {draft.type === "boolean" ? (
              <select id="fd" className="main-input" value={draft.def} onChange={(e) => setDraft({ ...draft, def: e.target.value })}>
                <option value="">—</option>
                <option value="true">{t("common.yes")}</option>
                <option value="false">{t("common.no")}</option>
              </select>
            ) : draft.type === "enum" ? (
              <select id="fd" className="main-input" value={draft.def} onChange={(e) => setDraft({ ...draft, def: e.target.value })}>
                <option value="">—</option>
                {draft.options.split(/[\n,]/).map((s) => s.trim()).filter(Boolean).map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : (
              <input id="fd" className="main-input" type={draft.type === "date" ? "date" : "text"} inputMode={draft.type === "number" ? "decimal" : undefined} value={draft.def} onChange={(e) => setDraft({ ...draft, def: e.target.value })} />
            )}
          </Field>
          <Toggle checked={draft.required} onChange={(v) => setDraft({ ...draft, required: v })} label={t("fld.required")} hint={t("fld.requiredHint")} />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={t("fld.deleteTitle", { name: deleting ?? "" })}
        description={t("fld.deleteHint")}
        confirmLabel={t("common.delete")}
        tone="danger"
        busy={deleteField.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteField.mutateAsync(deleting);
          } catch (e) {
            fail(e);
          }
          setDeleting(null);
        }}
      />
    </div>
  );
};

export default Fields;
