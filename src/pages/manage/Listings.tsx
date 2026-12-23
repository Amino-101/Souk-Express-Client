import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Eye, EyeOff, Package, Pencil, Plus, Trash2 } from "lucide-react";
import {
  useListingsList,
  useBulkDeleteListings,
  useBulkVisibilityListings,
  useBulkAvailabilityListings,
  useBulkCategoriesListings,
} from "../../hooks/useListings";
import { useCategoriesList } from "../../hooks/useCategories";
import { useMoney } from "../../hooks/useMoney";
import { useI18n } from "../../i18n/context";
import { useToast } from "../../components/toastContext";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { Card, EmptyState, ErrorBanner, PageHeader, Spinner } from "../../components/ui";
import { effectivePrice } from "../../storefront/storeContext";
import { ProductForm } from "./ProductForm";
import type { Availability, Listing } from "../../models/ListingModels";

const PAGE_SIZE = 20;
const AVAILABILITIES: Availability[] = ["available", "out_of_stock", "coming_soon"];
const AVAIL_TONE: Record<Availability, string> = {
  available: "bg-emerald-50 text-emerald-700",
  out_of_stock: "bg-rose-50 text-rose-700",
  coming_soon: "bg-amber-50 text-amber-700",
};

const Listings = () => {
  const { t } = useI18n();
  const money = useMoney();
  const toast = useToast();
  const { data: categories = [] } = useCategoriesList();

  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [availability, setAvailability] = useState<"" | Availability>("");
  const [visibility, setVisibility] = useState<"" | "visible" | "hidden">("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setQ(search);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(id);
  }, [search]);

  const query = useMemo(
    () => ({
      q: q || undefined,
      category: category || undefined,
      availability: availability || undefined,
      visible: visibility === "" ? undefined : visibility === "visible",
      page,
      limit: PAGE_SIZE,
    }),
    [q, category, availability, visibility, page]
  );
  const { data, isLoading, error, refetch } = useListingsList(query);
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const bulkDelete = useBulkDeleteListings();
  const bulkVisible = useBulkVisibilityListings();
  const bulkAvail = useBulkAvailabilityListings();
  const bulkCats = useBulkCategoriesListings();

  const [selected, setSelected] = useState<Set<string>>(new Set());
  useEffect(() => setSelected(new Set()), [query]);
  const ids = [...selected];
  const allChecked = items.length > 0 && items.every((i) => selected.has(i.id));

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Listing | undefined>();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const catName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const filtered = Boolean(q || category || availability || visibility);

  const run = async (p: Promise<unknown>) => {
    try {
      await p;
      toast.show(t("common.saved"));
      setSelected(new Set());
    } catch (e) {
      toast.show(e instanceof Error ? e.message : t("common.error"), "error");
    }
  };

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const openNew = () => {
    setEditing(undefined);
    setFormOpen(true);
  };
  const openEdit = (l: Listing) => {
    setEditing(l);
    setFormOpen(true);
  };

  const stockBadge = (l: Listing) =>
    l.stock === null || l.stock === undefined ? null : (
      <span className={clsx("text-xs tabular-nums", l.stock === 0 ? "text-rose-600" : l.stock <= 3 ? "text-amber-600" : "text-gray-500")}>
        {t("prod.inStockN", { n: l.stock })}
      </span>
    );

  const priceCell = (l: Listing) => {
    const p = effectivePrice(l);
    return (
      <div className="tabular-nums">
        <div className="font-medium">{money(p)}</div>
        {p < l.price ? <div className="text-xs text-gray-400 line-through">{money(l.price)}</div> : null}
      </div>
    );
  };

  const thumb = (l: Listing) =>
    l.images[0]?.url ? (
      <img src={l.images[0].url} alt="" className="h-12 w-12 shrink-0 rounded-md object-cover" />
    ) : (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-gray-100 text-gray-400">
        <Package className="h-5 w-5" />
      </div>
    );

  const availSelect = (value: string, onChange: (v: string) => void, placeholder: string, className: string) => (
    <select aria-label={t("prod.availability")} className={className} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {AVAILABILITIES.map((a) => <option key={a} value={a}>{t(`avail.${a}`)}</option>)}
    </select>
  );

  return (
    <div>
      <PageHeader
        title={t("prod.title")}
        subtitle={t("prod.subtitle", { n: total })}
        actions={
          <button className="main-button inline-flex items-center gap-1" onClick={openNew}>
            <Plus className="h-4 w-4" /> {t("prod.new")}
          </button>
        }
      />
      <ErrorBanner error={error} onRetry={() => refetch()} />

      <Card padded={false}>
        <div className="flex flex-col gap-2 border-b border-gray-100 p-3 sm:flex-row sm:flex-wrap sm:items-center">
          <input className="main-input sm:max-w-xs" placeholder={t("prod.search")} value={search} onChange={(e) => setSearch(e.target.value)} />
          <select aria-label={t("fld.core.categories")} className="main-input sm:w-44" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
            <option value="">{t("prod.allCategories")}</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {availSelect(availability, (v) => { setAvailability(v as "" | Availability); setPage(1); }, t("prod.allAvailability"), "main-input sm:w-44")}
          <select aria-label={t("prod.visible")} className="main-input sm:w-40" value={visibility} onChange={(e) => { setVisibility(e.target.value as "" | "visible" | "hidden"); setPage(1); }}>
            <option value="">{t("prod.allVisibility")}</option>
            <option value="visible">{t("prod.shown")}</option>
            <option value="hidden">{t("prod.hidden")}</option>
          </select>
        </div>

        {ids.length ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 bg-main/5 px-3 py-2 text-sm">
            <span className="font-medium">{t("prod.selected", { n: ids.length })}</span>
            <button className="ghost-button btn-sm inline-flex items-center gap-1" onClick={() => run(bulkVisible.mutateAsync({ ids, visible: true }))}><Eye className="h-4 w-4" />{t("prod.show")}</button>
            <button className="ghost-button btn-sm inline-flex items-center gap-1" onClick={() => run(bulkVisible.mutateAsync({ ids, visible: false }))}><EyeOff className="h-4 w-4" />{t("prod.hide")}</button>
            {availSelect("", (v) => v && void run(bulkAvail.mutateAsync({ ids, availability: v as Availability })), t("prod.setAvailability"), "h-8 rounded-md border border-gray-200 bg-white px-2 text-sm")}
            {categories.length ? (
              <select
                aria-label={t("fld.core.categories")}
                className="h-8 rounded-md border border-gray-200 bg-white px-2 text-sm"
                value=""
                onChange={(e) => e.target.value && void run(bulkCats.mutateAsync({ ids, categories: [e.target.value], mode: "add" }))}
              >
                <option value="">{t("prod.addToCategory")}</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            ) : null}
            <button className="ghost-button btn-sm inline-flex items-center gap-1 text-rose-600" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" />{t("common.delete")}</button>
          </div>
        ) : null}

        {isLoading ? (
          <div className="p-6"><Spinner /></div>
        ) : items.length === 0 ? (
          <EmptyState title={filtered ? t("prod.noMatch") : t("prod.none")}>
            {filtered ? null : <button className="main-button mt-2" onClick={openNew}>{t("prod.addFirst")}</button>}
          </EmptyState>
        ) : (
          <>
            <table className="hidden w-full text-sm md:table">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="w-10 px-3 py-2">
                    <input type="checkbox" aria-label={t("common.all")} checked={allChecked} onChange={() => setSelected(allChecked ? new Set() : new Set(items.map((i) => i.id)))} />
                  </th>
                  <th className="px-3 py-2 text-start">{t("prod.name")}</th>
                  <th className="px-3 py-2 text-start">{t("prod.price")}</th>
                  <th className="px-3 py-2 text-start">{t("prod.availability")}</th>
                  <th className="px-3 py-2 text-start">{t("fld.core.categories")}</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((l) => (
                  <tr key={l.id} className={clsx("hover:bg-gray-50", !l.visible && "opacity-60")}>
                    <td className="px-3 py-2 text-center">
                      <input type="checkbox" aria-label={l.name} checked={selected.has(l.id)} onChange={() => toggle(l.id)} />
                    </td>
                    <td className="px-3 py-2">
                      <button className="flex items-center gap-3 text-start" onClick={() => openEdit(l)}>
                        {thumb(l)}
                        <div className="min-w-0">
                          <div className="truncate font-medium text-gray-900 hover:underline">{l.name}</div>
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <span className="font-mono">{l.reference}</span>
                            {!l.visible ? <span className="inline-flex items-center gap-0.5"><EyeOff className="h-3 w-3" />{t("prod.hidden")}</span> : null}
                          </div>
                        </div>
                      </button>
                    </td>
                    <td className="px-3 py-2">{priceCell(l)}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-col items-start gap-0.5">
                        <span className={clsx("rounded-full px-2 py-0.5 text-xs font-medium", AVAIL_TONE[l.availability])}>{t(`avail.${l.availability}`)}</span>
                        {stockBadge(l)}
                      </div>
                    </td>
                    <td className="max-w-[14rem] px-3 py-2 text-xs text-gray-500">
                      <span className="line-clamp-2">{l.categories.map((c) => catName.get(c)).filter(Boolean).join(", ") || "—"}</span>
                    </td>
                    <td className="px-3 py-2 text-end">
                      <button className="icon-button" aria-label={t("common.edit")} onClick={() => openEdit(l)}><Pencil className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="divide-y divide-gray-100 md:hidden">
              {items.map((l) => (
                <li key={l.id} className={clsx("flex items-center gap-3 p-3", !l.visible && "opacity-60")}>
                  <input type="checkbox" aria-label={l.name} checked={selected.has(l.id)} onChange={() => toggle(l.id)} />
                  <button className="flex min-w-0 flex-1 items-center gap-3 text-start" onClick={() => openEdit(l)}>
                    {thumb(l)}
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{l.name}</div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={clsx("rounded-full px-2 py-0.5 text-xs", AVAIL_TONE[l.availability])}>{t(`avail.${l.availability}`)}</span>
                        {stockBadge(l)}
                      </div>
                    </div>
                    {priceCell(l)}
                  </button>
                </li>
              ))}
            </ul>

            {pages > 1 ? (
              <div className="flex items-center justify-between border-t border-gray-100 px-3 py-2 text-sm">
                <button className="ghost-button btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>{t("common.previous")}</button>
                <span className="tabular-nums text-gray-500">{page} / {pages}</span>
                <button className="ghost-button btn-sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>{t("common.next")}</button>
              </div>
            ) : null}
          </>
        )}
      </Card>

      <ProductForm open={formOpen} onClose={() => setFormOpen(false)} editing={editing} />

      <ConfirmDialog
        open={confirmDelete}
        title={t("prod.deleteTitle", { n: ids.length })}
        description={t("prod.deleteHint")}
        confirmLabel={t("common.delete")}
        tone="danger"
        busy={bulkDelete.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await run(bulkDelete.mutateAsync(ids));
          setConfirmDelete(false);
        }}
      />
    </div>
  );
};

export default Listings;
