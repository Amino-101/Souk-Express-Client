import React, { useEffect, useMemo, useState } from "react";
import {
  useBlueprint,
  useEffectiveBlueprint,
  usePatchHiddenFields,
  useCreateCustomField,
  useUpdateCustomField,
  useDeleteCustomField,
  useUpsertBlueprint,
} from "../../../hooks/useListingBlueprint";
import { Modal } from "../../../components/common/Modal";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";

import type {
  DefaultCustomField,
  Availability,
  CustomFieldType,
  CustomFieldScope,
  HideableField,
} from "../../../models/BlueprintModels";

type SectionCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};
const SectionCard: React.FC<SectionCardProps> = ({
  title,
  subtitle,
  children,
}) => (
  <div className="section-card">
    <div>
      <h2 className="text-xl font-semibold text-bg-main">{title}</h2>
      {subtitle ? (
        <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
      ) : null}
    </div>
    {children}
  </div>
);

const REQUIRED_CORE_FIELDS = ["name", "reference", "visible"] as const;

const CORE_LABELS: Record<string, string> = {
  name: "Name",
  reference: "Reference",
  visible: "Visibility",
  description: "Description",
  categories: "Categories",
  images: "Images",
  price: "Price",
  availability: "Availability",
  discount: "Discount",
};

const AVAILABILITY_OPTIONS: Availability[] = [
  "available",
  "out_of_stock",
  "coming_soon",
];
const AVAILABILITY_FRIENDLY: Record<Availability, string> = {
  available: "Available",
  out_of_stock: "Out of stock",
  coming_soon: "Coming soon",
};

const TYPE_OPTIONS: CustomFieldType[] = [
  "string",
  "number",
  "boolean",
  "date",
  "enum",
  "json",
];

const SCOPE_OPTIONS: CustomFieldScope[] = ["product", "variant"];

const HIDEABLE_TOKENS = [
  "description",
  "categories",
  "images",
  "price",
  "availability",
  "discount",
] as const satisfies readonly HideableField[];

function isHideableField(x: string): x is HideableField {
  return (HIDEABLE_TOKENS as readonly string[]).includes(x as HideableField);
}

function omit<T extends Record<string, unknown>, K extends keyof T>(
  obj: T,
  ...keys: K[]
): Omit<T, K> {
  const clone = { ...obj };
  for (const k of keys) delete clone[k];
  return clone as Omit<T, K>;
}

function formatDefaultPreview(f: DefaultCustomField): string {
  if (f.defaultValue == null || f.defaultValue === "") return "—";
  if (f.type === "json") {
    try {
      return JSON.stringify(f.defaultValue);
    } catch {
      return String(f.defaultValue);
    }
  }
  return String(f.defaultValue);
}

function parseDefaultFromString(type: CustomFieldType, raw: string): unknown {
  if (!raw) return "";
  if (type === "number") {
    const n = Number(raw);
    return Number.isNaN(n) ? undefined : n;
  }
  if (type === "boolean") return raw === "true";
  if (type === "json") {
    try {
      return JSON.parse(raw);
    } catch {
      return undefined;
    }
  }
  return raw;
}

function friendlyTokenLabel(token: string): string {
  if (token.startsWith("custom:")) {
    const key = token.replace(/^custom:/, "");
    return `Custom: ${key}`;
  }
  return CORE_LABELS[token] || token;
}

const Fields: React.FC = () => {
  const bpQ = useBlueprint();
  const effQ = useEffectiveBlueprint();

  const patchHidden = usePatchHiddenFields();
  const upsertBp = useUpsertBlueprint();
  const createField = useCreateCustomField();
  const updateField = useUpdateCustomField();
  const deleteField = useDeleteCustomField();

  const isLoading = bpQ.isLoading || effQ.isLoading;
  const loadError = bpQ.isError || effQ.isError;

  const blueprint = bpQ.data;
  const effective = effQ.data;

  const [defaultAvailability, setDefaultAvailability] =
    useState<Availability>("available");
  const [allowDiscounts, setAllowDiscounts] = useState<boolean>(true);

  useEffect(() => {
    if (blueprint) {
      setDefaultAvailability(blueprint.defaultAvailability);
      setAllowDiscounts(blueprint.allowDiscounts);
    }
  }, [blueprint]);

  const optionalCoreFields: HideableField[] = useMemo(() => {
    const vis = effective?.visibleCoreFields ?? [];
    const hid = effective?.hiddenCoreFields ?? [];
    const all = [...new Set([...vis, ...hid])];
    return all.filter(isHideableField);
  }, [effective?.visibleCoreFields, effective?.hiddenCoreFields]);

  const hiddenSet = useMemo(
    () => new Set<HideableField>(blueprint?.hiddenFields ?? []),
    [blueprint]
  );

  const toggleCoreField = (field: HideableField) => {
    const currentlyHidden = hiddenSet.has(field);
    if (currentlyHidden) {
      patchHidden.mutate({ remove: [field] });
    } else {
      patchHidden.mutate({ add: [field] });
    }
  };

  const [orderDraft, setOrderDraft] = useState<string[]>([]);
  useEffect(() => {
    if (effective?.fieldOrderResolved) {
      setOrderDraft(effective.fieldOrderResolved);
    }
  }, [effective?.fieldOrderResolved]);

  const visibleOrder = useMemo(
    () => (orderDraft || []).filter((t) => t !== "customFields"),
    [orderDraft]
  );

  const moveVisibleToken = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (i < 0 || j < 0 || i >= visibleOrder.length || j >= visibleOrder.length)
      return;

    const positions = visibleOrder.map((tok) =>
      orderDraft.findIndex((t) => t === tok)
    );

    const fromFull = positions[i];
    const toFull = positions[j];
    if (fromFull < 0 || toFull < 0) return;

    setOrderDraft((curr) => {
      const next = [...curr];
      const tmp = next[fromFull];
      next[fromFull] = next[toFull];
      next[toFull] = tmp;
      return next;
    });
  };

  const saveOrder = () => {
    upsertBp.mutate({ fieldOrder: orderDraft });
  };

  const resetOrder = () => {
    upsertBp.mutate({ fieldOrder: [] });
  };

  type DraftField = Omit<DefaultCustomField, "options" | "defaultValue"> & {
    optionsText: string;
    defaultText: string;
  };

  const [editOpen, setEditOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftField>({
    key: "",
    type: "string",
    unit: "",
    scope: "product",
    required: false,
    optionsText: "",
    defaultText: "",
  });

  const openCreate = () => {
    setEditingKey(null);
    setDraft({
      key: "",
      type: "string",
      unit: "",
      scope: "product",
      required: false,
      optionsText: "",
      defaultText: "",
    });
    setEditOpen(true);
  };

  const openEdit = (f: DefaultCustomField) => {
    setEditingKey(f.key);
    setDraft({
      key: f.key,
      type: f.type,
      unit: f.unit || "",
      scope: f.scope || "product",
      required: !!f.required,
      optionsText: (f.options || []).join("\n"),
      defaultText:
        f.type === "json"
          ? (() => {
              try {
                return JSON.stringify(f.defaultValue ?? null, null, 2);
              } catch {
                return String(f.defaultValue ?? "");
              }
            })()
          : String(f.defaultValue ?? ""),
    });
    setEditOpen(true);
  };

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteKey, setDeleteKey] = useState<string | null>(null);
  const confirmDelete = (key: string) => {
    setDeleteKey(key);
    setDeleteOpen(true);
  };

  const submitDelete = async () => {
    if (!deleteKey) return;
    try {
      await deleteField.mutateAsync(deleteKey);
    } finally {
      setDeleteOpen(false);
      setDeleteKey(null);
    }
  };

  const canSaveDraft = useMemo(() => {
    if (!draft.key.trim()) return false;
    if (draft.type === "enum") {
      const opts = draft.optionsText
        .split(/[\n,]/g)
        .map((s) => s.trim())
        .filter(Boolean);
      if (opts.length === 0) return false;
    }
    if (draft.type === "number" && draft.defaultText) {
      return !Number.isNaN(Number(draft.defaultText));
    }
    if (draft.type === "json" && draft.defaultText) {
      try {
        JSON.parse(draft.defaultText);
      } catch {
        return false;
      }
    }
    return true;
  }, [draft]);

  const submitDraft = async () => {
    if (!canSaveDraft) return;

    const options =
      draft.type === "enum"
        ? draft.optionsText
            .split(/[\n,]/g)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    const defaultValue = parseDefaultFromString(draft.type, draft.defaultText);

    const payload: DefaultCustomField = {
      key: draft.key.trim(),
      type: draft.type,
      defaultValue,
      unit: draft.unit || "",
      options,
      scope: draft.scope || "product",
      required: !!draft.required,
    };

    if (editingKey) {
      const patchSansKey = omit(payload, "key");
      await updateField.mutateAsync({
        key: editingKey,
        patch: patchSansKey,
      });
    } else {
      await createField.mutateAsync(payload);
    }

    setEditOpen(false);
    setEditingKey(null);
  };

  const saveDefaults = () => {
    upsertBp.mutate({
      defaultAvailability,
      allowDiscounts,
    });
  };

  return (
    <div className="h-fit flex flex-col items-left px-12 py-8">
      {/* Header */}
      <div className="text-left mb-12">
        <h1 className="text-2xl font-semibold text-bg-main mb-1">
          Listing Fields
        </h1>
        <p className="text-sm text-gray-500">
          Choose which fields appear on your listing form, set default values,
          and add your own custom attributes.{" "}
          <span className="font-medium">Name</span>,{" "}
          <span className="font-medium">Reference</span>, and{" "}
          <span className="font-medium">Visibility</span> are always shown.
        </p>

        {loadError ? (
          <div
            className="mt-3 inline-flex items-center gap-2 rounded bg-red-50 px-3 py-1 text-sm text-red-700"
            role="alert"
          >
            <span>
              {(bpQ.error as Error)?.message ||
                (effQ.error as Error)?.message ||
                "Failed to load blueprint"}
            </span>
          </div>
        ) : null}
      </div>

      {/* Core Fields */}
      <SectionCard
        title="Core Fields"
        subtitle="Built-in fields for every listing. Required ones are locked."
      >
        {isLoading ? (
          <div className="empty-state">Loading…</div>
        ) : (
          <>
            {/* Locked */}
            <div className="list-surface">
              {REQUIRED_CORE_FIELDS.map((f) => (
                <div key={f} className="list-row">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{CORE_LABELS[f]}</span>
                    <span className="badge-muted">locked</span>
                  </div>
                  <div className="text-xs text-gray-400">Always visible</div>
                </div>
              ))}
            </div>

            {/* Optional */}
            <div className="mt-6">
              <h3 className="text-sm font-medium text-gray-700 mb-2">
                Optional core fields
              </h3>
              <div className="list-surface">
                {optionalCoreFields.length === 0 ? (
                  <div className="empty-state">No optional fields.</div>
                ) : (
                  optionalCoreFields.map((f) => {
                    const hidden = hiddenSet.has(f);
                    return (
                      <div key={f} className="list-row">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {CORE_LABELS[f] || f}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-gray-500">
                            {hidden ? "Hidden" : "Visible"}
                          </span>
                          <button
                            className="secondary-button"
                            onClick={() => toggleCoreField(f)}
                            disabled={patchHidden.isPending}
                            title={hidden ? "Show field" : "Hide field"}
                          >
                            {patchHidden.isPending
                              ? "Updating…"
                              : hidden
                              ? "Show"
                              : "Hide"}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </>
        )}
      </SectionCard>

      {/* Defaults & Rules */}
      <div className="mt-12">
        <SectionCard
          title="Defaults & Rules"
          subtitle="Pre-fill values and control whether discounts can be used."
        >
          {isLoading ? (
            <div className="empty-state">Loading…</div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 gap-6 items-start">
                {/* Availability (friendly labels, styled select) */}
                <div className="form-row">
                  <label className="form-label" htmlFor="defaultAvailability">
                    Default availability
                  </label>
                  <div className="select-wrapper mt-1">
                    <select
                      id="defaultAvailability"
                      className="select"
                      value={defaultAvailability}
                      onChange={(e) =>
                        setDefaultAvailability(e.target.value as Availability)
                      }
                    >
                      {AVAILABILITY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {AVAILABILITY_FRIENDLY[opt]}
                        </option>
                      ))}
                    </select>
                    <span className="select-icon" aria-hidden="true">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 20 20"
                        fill="none"
                      >
                        <path
                          d="M6 8l4 4 4-4"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </div>
                  <p className="form-hint">
                    New listings start with this status.
                  </p>
                </div>

                {/* Discounts (aligned to the same baseline) */}
                <div className="form-row">
                  <label className="form-label" htmlFor="discountsToggle">
                    Discounts
                  </label>
                  <div className="mt-1">
                    <button
                      id="discountsToggle"
                      className="secondary-button"
                      onClick={() => setAllowDiscounts((v) => !v)}
                    >
                      {allowDiscounts ? "Allowed" : "Disabled"}
                    </button>
                  </div>
                  <p className="form-hint">
                    {allowDiscounts
                      ? "The discount input will be available."
                      : "The discount input will be hidden."}
                  </p>
                </div>
              </div>

              {/* Save defaults aligned right */}
              <div className="mt-4 flex justify-end">
                <button
                  className="main-button disabled:opacity-60"
                  onClick={saveDefaults}
                  disabled={upsertBp.isPending}
                >
                  {upsertBp.isPending ? "Saving…" : "Save defaults"}
                </button>
              </div>
            </>
          )}
        </SectionCard>
      </div>

      {/* Custom Fields */}
      <div className="mt-12">
        <SectionCard
          title="Custom Fields"
          subtitle="Create attributes specific to your catalog (e.g., Brand, Material, Color)."
        >
          {isLoading ? (
            <div className="empty-state">Loading…</div>
          ) : (
            <>
              <p className="text-xs text-gray-500 mb-3">
                <span className="font-medium">Scope</span> controls where the
                field lives: <span className="ml-1 badge-muted">Product</span> =
                one value per product,{" "}
                <span className="badge-muted">Variant</span> = each size/color
                can have its own value.
              </p>

              <div className="mb-4">
                <button className="main-button" onClick={openCreate}>
                  Add custom field
                </button>
              </div>

              <div className="list-surface">
                {(blueprint?.defaultCustomFields || []).length === 0 ? (
                  <div className="empty-state">No custom fields yet.</div>
                ) : (
                  blueprint!.defaultCustomFields.map((f) => (
                    <div key={f.key} className="list-row">
                      <div className="min-w-0">
                        <div className="font-medium truncate flex flex-wrap items-center gap-2">
                          <span>{f.key}</span>
                          <span className="badge-muted">{f.type}</span>
                          <span className="badge-muted">
                            {f.scope === "variant"
                              ? "Variant scope"
                              : "Product scope"}
                          </span>
                          {f.required ? (
                            <span className="badge-muted">Required</span>
                          ) : null}
                        </div>

                        <div className="text-xs text-gray-500 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                          {f.unit ? (
                            <span>
                              Unit: <span className="font-mono">{f.unit}</span>
                            </span>
                          ) : null}
                          {f.type === "enum" ? (
                            <span>
                              Options:{" "}
                              <span className="font-mono">
                                {(f.options || []).join(", ") || "—"}
                              </span>
                            </span>
                          ) : null}
                          <span>
                            Default:{" "}
                            <span className="font-mono">
                              {formatDefaultPreview(f)}
                            </span>
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          className="secondary-button"
                          onClick={() => openEdit(f)}
                        >
                          Edit
                        </button>
                        <button
                          className="px-3 py-2 text-sm rounded border hover:bg-red-50 text-red-600 border-red-200 transition"
                          onClick={() => confirmDelete(f.key)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {(createField.isError ||
                updateField.isError ||
                deleteField.isError) && (
                <div
                  className="mt-4 inline-flex items-center gap-2 rounded bg-red-50 px-3 py-1 text-sm text-red-700"
                  role="alert"
                >
                  <span>
                    {(createField.error as Error)?.message ||
                      (updateField.error as Error)?.message ||
                      (deleteField.error as Error)?.message ||
                      "Operation failed"}
                  </span>
                </div>
              )}
            </>
          )}
        </SectionCard>
      </div>

      {/* Field Order */}
      <div className="mt-12">
        <SectionCard
          title="Field Order"
          subtitle="Reorder how fields appear on the create/edit listing form."
        >
          {isLoading ? (
            <div className="empty-state">Loading…</div>
          ) : visibleOrder.length === 0 ? (
            <div className="empty-state">No fields to order.</div>
          ) : (
            <>
              <div className="list-surface">
                {visibleOrder.map((t, i) => {
                  const isCustom = t.startsWith("custom:");
                  return (
                    <div key={`${t}-${i}`} className="list-row">
                      <div className="min-w-0">
                        <div className="font-medium truncate flex items-center gap-2">
                          <span>{friendlyTokenLabel(t)}</span>
                          {isCustom && (
                            <span className="badge-muted">custom</span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500">
                          token: <span className="font-mono">{t}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          className="secondary-button"
                          onClick={() => moveVisibleToken(i, -1)}
                          disabled={i === 0 || upsertBp.isPending}
                          title="Move up"
                        >
                          ↑
                        </button>
                        <button
                          className="secondary-button"
                          onClick={() => moveVisibleToken(i, +1)}
                          disabled={
                            i === visibleOrder.length - 1 || upsertBp.isPending
                          }
                          title="Move down"
                        >
                          ↓
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* Align right */}
              <div className="mt-3 flex gap-2 justify-end">
                <button
                  className="main-button disabled:opacity-60"
                  onClick={saveOrder}
                  disabled={upsertBp.isPending}
                >
                  {upsertBp.isPending ? "Saving…" : "Save order"}
                </button>
                <button
                  className="secondary-button disabled:opacity-60"
                  onClick={resetOrder}
                  disabled={upsertBp.isPending}
                  title="Let the server recompute default ordering"
                >
                  Reset order
                </button>
              </div>
            </>
          )}
        </SectionCard>
      </div>

      {/* Create/Edit Custom Field Modal */}
      <Modal
        open={editOpen}
        onClose={() => {
          if (createField.isPending || updateField.isPending) return;
          setEditOpen(false);
          setEditingKey(null);
        }}
        title={editingKey ? "Edit custom field" : "Add custom field"}
        description="Define a custom attribute for your listings."
        size="md"
        footer={
          <>
            <button
              className="secondary-button disabled:opacity-60"
              onClick={() => {
                if (createField.isPending || updateField.isPending) return;
                setEditOpen(false);
                setEditingKey(null);
              }}
              disabled={createField.isPending || updateField.isPending}
            >
              Cancel
            </button>
            <button
              className="main-button disabled:opacity-60"
              onClick={submitDraft}
              disabled={
                createField.isPending || updateField.isPending || !canSaveDraft
              }
            >
              {createField.isPending || updateField.isPending
                ? "Saving…"
                : "Save"}
            </button>
          </>
        }
      >
        {/* Tighter, aligned layout */}
        <div className="grid sm:grid-cols-2 gap-4">
          {/* Key */}
          <div className="sm:col-span-2">
            <label className="form-label" htmlFor="cf-key">
              Key
            </label>
            <input
              id="cf-key"
              className="mt-1 main-input w-full"
              placeholder="e.g. brand, material, color"
              value={draft.key}
              onChange={(e) => setDraft((d) => ({ ...d, key: e.target.value }))}
              disabled={!!editingKey}
            />
            <p className="form-hint">
              Internal name. You can’t change it later.
            </p>
          </div>

          {/* Type */}
          <div>
            <label className="form-label" htmlFor="cf-type">
              Type
            </label>
            <div className="select-wrapper mt-1">
              <select
                id="cf-type"
                className="select"
                value={draft.type}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    type: e.target.value as CustomFieldType,
                    optionsText: "",
                    defaultText: "",
                  }))
                }
                disabled={!!editingKey}
              >
                {TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <span className="select-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
                  <path
                    d="M6 8l4 4 4-4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          </div>

          {/* Scope */}
          <div>
            <label className="form-label" htmlFor="cf-scope">
              Scope
            </label>
            <div className="select-wrapper mt-1">
              <select
                id="cf-scope"
                className="select"
                value={draft.scope}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    scope: e.target.value as CustomFieldScope,
                  }))
                }
              >
                {SCOPE_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <span className="select-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
                  <path
                    d="M6 8l4 4 4-4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          </div>

          {/* Unit + Required (aligned row) */}
          <div>
            <label className="form-label" htmlFor="cf-unit">
              Unit (optional)
            </label>
            {/* Match select height for consistency */}
            <input
              id="cf-unit"
              className="mt-1 main-input w-full h-9"
              placeholder='e.g. "kg", "cm", "%"...'
              value={draft.unit}
              onChange={(e) =>
                setDraft((d) => ({ ...d, unit: e.target.value }))
              }
            />
            <p className="form-hint">Helpful for numbers (e.g., cm, kg, %).</p>
          </div>

          <div>
            <label className="form-label" htmlFor="cf-required">
              Required
            </label>
            <div className="select-wrapper mt-1">
              <select
                id="cf-required"
                className="select"
                value={draft.required ? "yes" : "no"}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    required: e.target.value === "yes",
                  }))
                }
              >
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
              <span className="select-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
                  <path
                    d="M6 8l4 4 4-4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          </div>

          {/* Type-specific inputs */}
          {draft.type === "enum" ? (
            <>
              <div className="sm:col-span-2">
                <label className="form-label" htmlFor="cf-options">
                  Options (one per line or comma-separated)
                </label>
                <textarea
                  id="cf-options"
                  className="mt-1 main-input w-full"
                  rows={4}
                  value={draft.optionsText}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, optionsText: e.target.value }))
                  }
                  placeholder={"Red\nBlue\nGreen"}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="form-label" htmlFor="cf-default">
                  Default (must match an option)
                </label>
                <input
                  id="cf-default"
                  className="mt-1 main-input w-full"
                  value={draft.defaultText}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, defaultText: e.target.value }))
                  }
                  placeholder="e.g. Red"
                />
              </div>
            </>
          ) : draft.type === "boolean" ? (
            <div className="sm:col-span-2">
              <label className="form-label">Default</label>
              <div className="mt-2">
                <button
                  className="secondary-button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      defaultText: d.defaultText === "true" ? "false" : "true",
                    }))
                  }
                >
                  {draft.defaultText === "true" ? "true" : "false"}
                </button>
              </div>
            </div>
          ) : draft.type === "json" ? (
            <div className="sm:col-span-2">
              <label className="form-label" htmlFor="cf-default-json">
                Default (JSON)
              </label>
              <textarea
                id="cf-default-json"
                className="mt-1 main-input w-full font-mono"
                rows={6}
                value={draft.defaultText}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, defaultText: e.target.value }))
                }
                placeholder='e.g. {"foo": 1}'
              />
            </div>
          ) : (
            <div className="sm:col-span-2">
              <label className="form-label" htmlFor="cf-default-generic">
                Default
              </label>
              <input
                id="cf-default-generic"
                className="mt-1 main-input w-full"
                value={draft.defaultText}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, defaultText: e.target.value }))
                }
                placeholder={
                  draft.type === "number"
                    ? "e.g. 42"
                    : draft.type === "date"
                    ? "YYYY-MM-DD or ISO date"
                    : "Enter a default value"
                }
              />
            </div>
          )}
        </div>
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={deleteOpen}
        title="Delete custom field?"
        description={
          deleteKey
            ? `Field “${deleteKey}” will be removed from your blueprint. Existing listings won't break, but won't get this field by default.`
            : ""
        }
        confirmLabel="Delete"
        tone="danger"
        busy={deleteField.isPending}
        onConfirm={submitDelete}
        onCancel={() => {
          if (deleteField.isPending) return;
          setDeleteOpen(false);
          setDeleteKey(null);
        }}
      />
    </div>
  );
};

export default Fields;
