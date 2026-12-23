import React, { useEffect, useMemo, useState } from "react";
import { Modal } from "../../components/common/Modal";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";

import {
  useListingsList,
  useCreateListing,
  useUpdateListing,
  useBulkDeleteListings,
} from "../../hooks/useListings";
import { useEffectiveBlueprint } from "../../hooks/useListingBlueprint";
import { useCategoriesList } from "../../hooks/useCategories";
import { ImageUploader } from "../../components/ImageUploader";
import { useMoney } from "../../hooks/useMoney";
import { parseMoney } from "../../lib/money";
import type { Category } from "../../services/Categories/categoriesService";

import type {
  Availability,
  CreateListingPayload,
  Listing,
  ListingImage,
  CustomField,
} from "../../models/ListingModels";

/* ================================
   Small helpers
   ================================ */

const isUuid = (s: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const onlyIds = (arr: unknown): string[] =>
  Array.isArray(arr)
    ? arr.filter((x): x is string => typeof x === "string" && isUuid(x))
    : [];

/* ================================
   Shared UI atoms
   ================================ */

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

/* ================================
   Category multi-select (combobox style)
   ================================ */

type CategoryMultiSelectProps = {
  options: Category[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
};

const CategoryMultiSelect: React.FC<CategoryMultiSelectProps> = ({
  options,
  selectedIds,
  onChange,
  placeholder = "Select categories…",
  disabled,
}) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return !qq
      ? options
      : options.filter((o) => o.name.toLowerCase().includes(qq));
  }, [q, options]);

  const selectedNames = useMemo(() => {
    const map = new Map(options.map((o) => [o.id, o.name]));
    return selectedIds.map((id) => map.get(id)).filter(Boolean) as string[];
  }, [options, selectedIds]);

  const toggle = (id: string) => {
    const set = new Set(selectedIds);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    onChange(Array.from(set));
  };

  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((s) => !s)}
        className="main-input h-9 w-full flex items-center justify-between gap-2"
      >
        <span className="truncate text-left">
          {selectedNames.length === 0 ? placeholder : selectedNames.join(", ")}
        </span>
        <svg
          className="shrink-0"
          width="16"
          height="16"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden
        >
          <path
            d="M6 8l4 4 4-4"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open ? (
        <div className="absolute z-20 mt-2 w-full rounded-lg border bg-white shadow-lg">
          <div className="p-2 border-b">
            <input
              className="main-input h-9 w-full"
              placeholder="Search categories…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoFocus
            />
          </div>
          <div className="max-h-56 overflow-auto py-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-500">No matches</div>
            ) : (
              filtered.map((c) => {
                const checked = selectedIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      className="w-5 h-5"
                      checked={checked}
                      onChange={() => toggle(c.id)}
                    />
                    <span className="text-sm">{c.name}</span>
                  </label>
                );
              })
            )}
          </div>
          <div className="flex items-center justify-between gap-2 p-2 border-t">
            <button
              className="text-sm text-gray-600 hover:underline"
              onClick={() => onChange([])}
            >
              Clear
            </button>
            <button className="main-button h-9" onClick={() => setOpen(false)}>
              Done
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

/* ================================
   Blueprint-driven form plumbing
   ================================ */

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

type CoreToken =
  | "name"
  | "reference"
  | "visible"
  | "description"
  | "categories"
  | "images"
  | "price"
  | "availability"
  | "discount";

function isCoreToken(t: string): t is CoreToken {
  return t in CORE_LABELS;
}

type CustomFieldMeta = {
  key: string;
  type: CustomField["type"];
  unit?: string;
  options?: string[];
  required?: boolean;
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

type DiscountValue =
  | {
      type: "PERCENT" | "AMOUNT";
      value: number | "";
      startsAt?: string;
      endsAt?: string;
    }
  | undefined;

function getCoreValue(draft: CreateListingPayload, token: CoreToken): unknown {
  return draft[token as keyof CreateListingPayload] as unknown;
}
function getCustomValue(draft: CreateListingPayload, key: string): unknown {
  const found = (draft.customFields ?? []).find((f) => f.key === key);
  return found?.value as unknown;
}
function setCustomValue(
  draft: CreateListingPayload,
  meta: CustomFieldMeta,
  value: unknown
): CreateListingPayload {
  const curr: CustomField[] = Array.isArray(draft.customFields)
    ? [...draft.customFields]
    : [];
  const idx = curr.findIndex((f) => f.key === meta.key);
  const updated: CustomField = {
    key: meta.key,
    type: meta.type,
    unit: meta.unit || "",
    options: meta.options || [],
    scope: "product",
    required: Boolean(meta.required),
    value,
  };
  if (idx >= 0) curr[idx] = { ...curr[idx], ...updated };
  else curr.push(updated);
  return { ...draft, customFields: curr };
}

/* ================================
   Dynamic field component
   ================================ */

type DynamicFieldProps = {
  token: string; // "name", "price", or "custom:<key>"
  value: unknown;
  onChange: (v: unknown) => void;
  allowDiscounts?: boolean;
  customFieldMeta?: CustomFieldMeta | null;
  categoriesOptions?: Category[];
  categoriesBusy?: boolean;
};

const DynamicField: React.FC<DynamicFieldProps> = ({
  token,
  value,
  onChange,
  allowDiscounts,
  customFieldMeta,
  categoriesOptions,
  categoriesBusy,
}) => {
  const isCustom = token.startsWith("custom:");
  const label = isCustom
    ? `Custom: ${customFieldMeta?.key ?? token}`
    : CORE_LABELS[token] ?? token;

  if (!isCustom && !isCoreToken(token)) return null;
  if (isCustom && !customFieldMeta) return null;

  if (!isCustom && isCoreToken(token)) {
    switch (token) {
      case "name":
      case "reference":
        return (
          <div className="col-span-1">
            <label className="form-label" htmlFor={token}>
              {label} {token === "name" ? "*" : ""}
            </label>
            <input
              id={token}
              className="mt-1 main-input h-9 w-full"
              value={typeof value === "string" ? value : ""}
              placeholder={token === "reference" ? "Auto" : undefined}
              onChange={(e) => onChange(e.target.value)}
            />
          </div>
        );

      case "visible":
        return (
          <div className="col-span-1">
            <label className="form-label" htmlFor="visible">
              {label}
            </label>
            <div className="select-wrapper mt-1">
              <select
                id="visible"
                className="select h-9"
                value={value === false ? "no" : "yes"}
                onChange={(e) => onChange(e.target.value === "yes")}
              >
                <option value="yes">Visible</option>
                <option value="no">Hidden</option>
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
        );

      case "description":
        return (
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="form-label" htmlFor="description">
              {label}
            </label>
            <textarea
              id="description"
              className="mt-1 main-input w-full"
              rows={4}
              value={typeof value === "string" ? value : ""}
              onChange={(e) => onChange(e.target.value)}
            />
          </div>
        );

      case "categories": {
        const ids = Array.isArray(value) ? (value as string[]) : [];
        return (
          <div className="col-span-1">
            <label className="form-label" htmlFor="categories">
              {label}
            </label>
            <div className="mt-1">
              <CategoryMultiSelect
                options={categoriesOptions || []}
                selectedIds={ids}
                onChange={(idsNext) => onChange(idsNext)}
                placeholder={
                  categoriesBusy ? "Loading categories…" : "Select categories…"
                }
                disabled={categoriesBusy}
              />
            </div>
            <p className="form-hint">Choose one or many categories.</p>
          </div>
        );
      }

      case "images":
        return (
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="form-label" htmlFor="images">
              {label}
            </label>
            <div className="mt-1">
              <ImageUploader
                value={Array.isArray(value) ? (value as ListingImage[]) : []}
                onChange={(imgs) => onChange(imgs)}
              />
            </div>
          </div>
        );

      case "price": {
        // keep as string while typing; convert in submit()
        const inputValue =
          typeof value === "number"
            ? String(value)
            : typeof value === "string"
            ? value
            : "";

        return (
          <div className="col-span-1">
            <label className="form-label" htmlFor="price">
              {label} (DT)
            </label>
            <input
              id="price"
              className="mt-1 main-input h-9 w-full"
              inputMode="decimal"
              type="text"
              placeholder="ex. 12,500"
              value={inputValue}
              onChange={(e) => onChange(e.target.value)}
            />
          </div>
        );
      }

      case "availability":
        return (
          <div className="col-span-1">
            <label className="form-label" htmlFor="availability">
              {label}
            </label>
            <div className="select-wrapper mt-1">
              <select
                id="availability"
                className="select h-9"
                value={
                  AVAILABILITY_OPTIONS.includes(value as Availability)
                    ? (value as Availability)
                    : "available"
                }
                onChange={(e) => onChange(e.target.value as Availability)}
              >
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {AVAILABILITY_FRIENDLY[opt]}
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
        );

      case "discount": {
        if (allowDiscounts === false) return null;
        const d = (value ?? undefined) as DiscountValue;
        return (
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="form-label" htmlFor="discount-type">
              {label}
            </label>
            <div className="grid grid-cols-3 gap-3 mt-1">
              <div className="select-wrapper">
                <select
                  id="discount-type"
                  className="select h-9"
                  value={d?.type ?? "PERCENT"}
                  onChange={(e) =>
                    onChange({
                      ...(d ?? {}),
                      type: e.target.value as "PERCENT" | "AMOUNT",
                    })
                  }
                >
                  <option value="PERCENT">Percent</option>
                  <option value="AMOUNT">Amount</option>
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
              <input
                className="main-input h-9 w-full"
                inputMode="decimal"
                type="text"
                placeholder="Value"
                value={
                  typeof d?.value === "number"
                    ? String(d?.value)
                    : (d?.value as string) ?? ""
                }
                onChange={(e) =>
                  onChange({
                    ...(d ?? {}),
                    value: e.target.value, // keep as string; convert on submit if needed
                  })
                }
              />
              <div className="flex items-center gap-2">
                <input
                  className="main-input h-9 w-full"
                  type="datetime-local"
                  value={d?.startsAt ? d.startsAt.slice(0, 16) : ""}
                  onChange={(e) =>
                    onChange({
                      ...(d ?? {}),
                      startsAt: e.target.value
                        ? new Date(e.target.value).toISOString()
                        : undefined,
                    })
                  }
                />
                <input
                  className="main-input h-9 w-full"
                  type="datetime-local"
                  value={d?.endsAt ? d.endsAt.slice(0, 16) : ""}
                  onChange={(e) =>
                    onChange({
                      ...(d ?? {}),
                      endsAt: e.target.value
                        ? new Date(e.target.value).toISOString()
                        : undefined,
                    })
                  }
                />
              </div>
            </div>
            <p className="form-hint">Optional time window (start / end).</p>
          </div>
        );
      }
    }
  }

  // ----- Custom fields -----
  const meta = customFieldMeta!;

  return (
    <div className="col-span-1">
      <label className="form-label" htmlFor={`cf-${meta.key}`}>
        {`Custom: ${meta.key}`}
        {meta.required ? " *" : ""}
      </label>

      {meta.type === "enum" ? (
        <div className="select-wrapper mt-1">
          <select
            id={`cf-${meta.key}`}
            className="select h-9"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">—</option>
            {(meta.options ?? []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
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
      ) : meta.type === "boolean" ? (
        <div className="select-wrapper mt-1">
          <select
            id={`cf-${meta.key}`}
            className="select h-9"
            value={value === true ? "true" : value === false ? "false" : ""}
            onChange={(e) =>
              onChange(e.target.value === "" ? "" : e.target.value === "true")
            }
          >
            <option value="">—</option>
            <option value="true">true</option>
            <option value="false">false</option>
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
      ) : meta.type === "json" ? (
        <textarea
          id={`cf-${meta.key}`}
          className="mt-1 main-input w-full font-mono"
          rows={4}
          value={
            typeof value === "object" && value !== null
              ? JSON.stringify(value, null, 2)
              : typeof value === "string"
              ? value
              : ""
          }
          onChange={(e) => {
            const text = e.target.value;
            try {
              onChange(text ? JSON.parse(text) : "");
            } catch {
              onChange(text);
            }
          }}
          placeholder='e.g. {"foo": 1}'
        />
      ) : meta.type === "number" ? (
        <div className="flex items-center gap-2">
          <input
            id={`cf-${meta.key}`}
            className="mt-1 main-input h-9 w-full"
            inputMode="decimal"
            type="text"
            value={
              typeof value === "number"
                ? String(value)
                : typeof value === "string"
                ? value
                : ""
            }
            onChange={(e) => onChange(e.target.value)} // keep string; convert on submit if you later need
          />
          {meta.unit ? (
            <span className="badge-muted mt-1">{meta.unit}</span>
          ) : null}
        </div>
      ) : meta.type === "date" ? (
        <input
          id={`cf-${meta.key}`}
          className="mt-1 main-input h-9 w-full"
          type="date"
          value={typeof value === "string" ? value.slice(0, 10) : ""}
          onChange={(e) => onChange(e.target.value || "")}
        />
      ) : (
        <input
          id={`cf-${meta.key}`}
          className="mt-1 main-input h-9 w-full"
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
        />
      )}

      {meta.unit && meta.type !== "number" ? (
        <p className="form-hint">
          Unit: <span className="font-mono">{meta.unit}</span>
        </p>
      ) : null}
    </div>
  );
};

/* ================================
   Tiny error boundary (to avoid hard crash)
   ================================ */

class FieldErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: unknown) {
    void err;
  }
  render() {
    if (this.state.hasError)
      return <div className="empty-state">Field rendering error.</div>;
    return this.props.children as React.ReactElement;
  }
}

/* ================================
   Editor (Create / Edit) modal
   ================================ */

type EditorModalProps = {
  open: boolean;
  onClose: () => void;
  initial?: Partial<Listing>;
  mode: "create" | "edit";
};

const EditorModal: React.FC<EditorModalProps> = ({
  open,
  onClose,
  initial,
  mode,
}) => {
  const { data: eff, isLoading } = useEffectiveBlueprint();
  const { data: categories = [], isLoading: catLoading } = useCategoriesList();

  const createM = useCreateListing();
  const updateM = useUpdateListing();

  const allowDiscounts = eff?.blueprint?.allowDiscounts ?? true;
  const tokens = eff?.fieldOrderResolved ?? [];

  const customMap: Record<string, CustomFieldMeta> = useMemo(() => {
    const m: Record<string, CustomFieldMeta> = {};
    (eff?.customFields ?? []).forEach((c) => {
      m[`custom:${c.key}`] = {
        key: c.key,
        type: c.type,
        unit: c.unit || "",
        options: c.options || [],
        required: Boolean(c.required),
      };
    });
    return m;
  }, [eff?.customFields]);

  const defaults = eff?.formDefaults || {};
  const [draft, setDraft] = useState<CreateListingPayload>({});
  const [stockText, setStockText] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (open) {
      const start: CreateListingPayload = { ...defaults, ...(initial ?? {}) };
      setDraft(start);
      setStockText(
        initial?.stock === null || initial?.stock === undefined ? "" : String(initial.stock)
      );
      setFormError("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const setField = (path: string, v: unknown) => {
    if (path.startsWith("custom:")) {
      const meta = customMap[path];
      if (!meta) return;
      setDraft((d) => setCustomValue(d, meta, v));
      return;
    }
    if (isCoreToken(path)) {
      setDraft((d) => ({ ...d, [path]: v } as CreateListingPayload));
    }
  };

  const saving = createM.isPending || updateM.isPending;

  const submit = async () => {
    const next: CreateListingPayload = { ...draft };

    // required fields
    const name = (next.name as unknown as string) || "";
    if (!name.trim()) {
      setFormError("Name is required.");
      return;
    }

    // categories
    next.categories = onlyIds(next.categories);

    // ---- price: convert from string buffer (once) ----
    const buildPayload = (): CreateListingPayload => {
      const { price, ...rest } = next as Record<string, unknown>;
      let priceNum: number | undefined;

      if (typeof price === "string") {
        const t = price.trim();
        if (t !== "") priceNum = parseMoney(t) ?? 0;
      } else if (typeof price === "number") {
        priceNum = price;
      }

      return {
        ...(rest as CreateListingPayload),
        ...(priceNum !== undefined ? { price: priceNum } : {}),
      };
    };

    const payload = buildPayload();

    // visible default
    if (typeof payload.visible !== "boolean") payload.visible = true;

    // availability default
    if (!AVAILABILITY_OPTIONS.includes(payload.availability as Availability)) {
      payload.availability = "available";
    }

    // stock: empty = not tracked
    const st = stockText.trim();
    if (st !== "" && !/^\d+$/.test(st)) {
      setFormError("Stock must be a whole number.");
      return;
    }
    payload.stock = st === "" ? null : parseInt(st, 10);

    setFormError("");
    try {
      if (mode === "create") {
        await createM.mutateAsync(payload);
      } else if (mode === "edit" && initial?.id) {
        await updateM.mutateAsync({ id: initial.id, patch: payload });
      }
      onClose();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Save failed");
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (saving) return;
        onClose();
      }}
      title={mode === "create" ? "Create product" : "Edit product"}
      description="Fill in the product details. Fields reflect your blueprint."
      footer={
        <>
          <button
            className="secondary-button h-9 disabled:opacity-60"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            className="main-button h-9 disabled:opacity-60"
            onClick={submit}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      {isLoading ? (
        <div className="empty-state">Loading fields…</div>
      ) : (
        <FieldErrorBoundary>
          {/* comfy, scrollable body */}
          <div className="max-h-[70vh] overflow-y-auto pe-1">
            {formError ? (
              <p className="mb-4 rounded bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {formError}
              </p>
            ) : null}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {tokens.map((t, idx) => {
                const val = t.startsWith("custom:")
                  ? getCustomValue(draft, t.replace(/^custom:/, ""))
                  : isCoreToken(t)
                  ? getCoreValue(draft, t)
                  : undefined;

                return (
                  <DynamicField
                    key={`${t}::${idx}`}
                    token={t}
                    value={val}
                    onChange={(v) => setField(t, v)}
                    allowDiscounts={allowDiscounts}
                    customFieldMeta={
                      t.startsWith("custom:") ? customMap[t] : null
                    }
                    categoriesOptions={categories}
                    categoriesBusy={catLoading}
                  />
                );
              })}
              <div className="col-span-1">
                <label className="form-label" htmlFor="stock">
                  Stock
                </label>
                <input
                  id="stock"
                  className="mt-1 main-input h-9 w-full"
                  inputMode="numeric"
                  placeholder="—"
                  value={stockText}
                  onChange={(e) => setStockText(e.target.value)}
                />
                <p className="form-hint">Leave empty if you don't count stock.</p>
              </div>
            </div>
          </div>
        </FieldErrorBoundary>
      )}
    </Modal>
  );
};

/* ================================
   Main page
   ================================ */

const Listings: React.FC = () => {
  const money = useMoney();
  const { data: categories = [], isLoading: catLoading } = useCategoriesList();

  const [formQ, setFormQ] = useState("");
  const [formCategories, setFormCategories] = useState<string[]>([]);

  const [filters, setFilters] = useState<{
    q?: string;
    category?: string | string[];
    page: number;
    limit: number;
  }>({
    q: undefined,
    category: undefined,
    page: 1,
    limit: 10,
  });

  const { data, isLoading, isError, error, refetch } = useListingsList(filters);
  const bulkDelete = useBulkDeleteListings();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"create" | "edit">("create");
  const [editing, setEditing] = useState<Listing | undefined>(undefined);

  const items = data?.items ?? [];

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const toggleSelect = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const selectAllOnPage = () =>
    setSelected((s) => {
      const n = new Set(s);
      items.forEach((it) => n.add(it.id));
      return n;
    });
  const clearSelection = () => setSelected(new Set());

  const openCreate = () => {
    setEditing(undefined);
    setEditorMode("create");
    setEditorOpen(true);
  };
  const openEdit = (row: Listing) => {
    setEditing(row);
    setEditorMode("edit");
    setEditorOpen(true);
  };

  const applyFilters = () =>
    setFilters((prev) => ({
      ...prev,
      q: formQ || undefined,
      category: formCategories.length ? formCategories : undefined,
      page: 1,
    }));
  const resetFilters = () => {
    setFormQ("");
    setFormCategories([]);
    setFilters((prev) => ({
      ...prev,
      q: undefined,
      category: undefined,
      page: 1,
    }));
  };

  const [confirmOpen, setConfirmOpen] = useState(false);
  const askBulkDelete = () => setConfirmOpen(true);
  const doBulkDelete = async () => {
    const ids = Array.from(selected);
    if (ids.length) {
      await bulkDelete.mutateAsync(ids);
      clearSelection();
      refetch();
    }
    setConfirmOpen(false);
  };

  const goPrev = () =>
    setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }));
  const goNext = () =>
    setFilters((prev) => ({
      ...prev,
      page: Math.min(
        Math.max(
          1,
          Math.ceil((data?.total ?? 0) / (data?.limit ?? prev.limit))
        ),
        prev.page + 1
      ),
    }));

  return (
    <div className="h-fit flex flex-col items-left">
      {/* Header */}
      <div className="text-left mb-8">
        <h1 className="text-2xl font-semibold text-bg-main mb-1">Listings</h1>
        <p className="text-sm text-gray-500">
          Manage your products. Create, edit, filter, and bulk delete.
        </p>

        {isError ? (
          <div
            className="mt-3 inline-flex items-center gap-2 rounded bg-red-50 px-3 py-1 text-sm text-red-700"
            role="alert"
          >
            <span>
              {(error as Error)?.message || "Failed to load listings"}
            </span>
          </div>
        ) : null}
      </div>

      {/* Filters */}
      <SectionCard title="Filters" subtitle="Search and narrow down your list.">
        <div className="grid grid-cols-12 gap-4">
          {/* Search */}
          <div className="col-span-12 sm:col-span-4">
            <div className="form-row">
              <label className="form-label" htmlFor="search">
                Search
              </label>
              <input
                id="search"
                className="main-input h-9 w-full"
                placeholder="Name, reference, description…"
                value={formQ}
                onChange={(e) => setFormQ(e.target.value)}
              />
              <p className="form-hint">
                Type part of a name, reference, or description.
              </p>
            </div>
          </div>

          {/* Categories */}
          <div className="col-span-12 sm:col-span-4">
            <div className="form-row">
              <label className="form-label" htmlFor="category">
                Categories
              </label>
              <div className="mt-1 sm:mt-0">
                <CategoryMultiSelect
                  options={categories}
                  selectedIds={formCategories}
                  onChange={setFormCategories}
                  placeholder={
                    catLoading ? "Loading…" : "Filter by categories…"
                  }
                  disabled={catLoading}
                />
              </div>
              <p className="form-hint">Choose one or more categories.</p>
            </div>
          </div>

          {/* Actions — uses invisible label + hint to keep perfect alignment */}
          <div className="col-span-12 sm:col-span-4">
            <div className="form-row">
              <label className="form-label invisible select-none">
                Actions
              </label>
              <div className="flex gap-2">
                <button className="main-button h-9" onClick={applyFilters}>
                  Apply
                </button>
                <button className="secondary-button h-9" onClick={resetFilters}>
                  Reset
                </button>
              </div>
              <p className="form-hint invisible select-none">spacer</p>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* List + actions */}
      <div className="mt-8">
        <SectionCard
          title="Products"
          subtitle="Select rows for bulk actions. Click a row to edit."
        >
          <div className="mb-4 flex items-center gap-2">
            <button className="main-button h-9" onClick={openCreate}>
              Create product
            </button>
            <button
              className="secondary-button h-9 disabled:opacity-60"
              onClick={askBulkDelete}
              disabled={selected.size === 0 || bulkDelete.isPending}
              title={
                selected.size === 0
                  ? "Select products first"
                  : "Delete selected"
              }
            >
              {bulkDelete.isPending
                ? "Deleting…"
                : `Delete selected (${selected.size})`}
            </button>
            {selected.size > 0 ? (
              <>
                <button
                  className="secondary-button h-9"
                  onClick={selectAllOnPage}
                >
                  Select all on page
                </button>
                <button
                  className="secondary-button h-9"
                  onClick={clearSelection}
                >
                  Clear selection
                </button>
              </>
            ) : null}
          </div>

          {isLoading ? (
            <div className="empty-state">Loading…</div>
          ) : items.length === 0 ? (
            <div className="empty-state">No products found.</div>
          ) : (
            <div className="list-surface">
              {items.map((row) => {
                const checked = selected.has(row.id);
                return (
                  <div
                    key={row.id}
                    className="list-row cursor-pointer"
                    onClick={(e) => {
                      if (
                        (e.target as HTMLElement).closest(
                          "input[type=checkbox]"
                        )
                      )
                        return;
                      openEdit(row);
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        className="w-5 h-5"
                        checked={checked}
                        onChange={() => toggleSelect(row.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                      {row.images?.[0]?.url ? (
                        <img
                          src={row.images[0].url}
                          alt=""
                          className="h-12 w-12 shrink-0 rounded-md object-cover"
                        />
                      ) : (
                        <div className="h-12 w-12 shrink-0 rounded-md bg-gray-100" />
                      )}
                      <div className="min-w-0">
                        <div className="font-medium truncate">
                          {row.name}{" "}
                          <span className="text-gray-400">
                            ({row.reference})
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 flex flex-wrap gap-x-3 gap-y-1 mt-1">
                          <span>{row.visible ? "Visible" : "Hidden"}</span>
                          <span>{AVAILABILITY_FRIENDLY[row.availability]}</span>
                          <span>{money(row.price)}</span>
                          {row.stock !== null && row.stock !== undefined ? (
                            <span className={row.stock === 0 ? "text-rose-600" : row.stock <= 3 ? "text-amber-600" : ""}>
                              Stock: {row.stock}
                            </span>
                          ) : null}
                          {row.categories?.length ? (
                            <span>Categories: {row.categories.length}</span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                    <div className="hidden text-sm text-gray-500 sm:block">
                      Updated {new Date(row.updatedAt).toLocaleString()}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              className="secondary-button h-9"
              onClick={goPrev}
              disabled={filters.page <= 1}
            >
              ← Prev
            </button>
            <span className="text-sm text-gray-600">
              Page {filters.page} /{" "}
              {Math.max(
                1,
                Math.ceil((data?.total ?? 0) / (data?.limit ?? filters.limit))
              )}
            </span>
            <button
              className="secondary-button h-9"
              onClick={goNext}
              disabled={
                filters.page >=
                Math.max(
                  1,
                  Math.ceil((data?.total ?? 0) / (data?.limit ?? filters.limit))
                )
              }
            >
              Next →
            </button>
          </div>
        </SectionCard>
      </div>

      {/* Create/Edit modal */}
      <EditorModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        initial={editing}
        mode={editorMode}
      />

      {/* Confirm bulk delete */}
      <ConfirmDialog
        open={confirmOpen}
        title="Delete selected products?"
        description={`You are about to delete ${selected.size} product(s). This cannot be undone.`}
        confirmLabel="Delete"
        tone="danger"
        busy={bulkDelete.isPending}
        onConfirm={doBulkDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export default Listings;
