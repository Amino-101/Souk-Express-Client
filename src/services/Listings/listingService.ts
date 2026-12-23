import { myShopId } from "../Shop/currentShop";
import { supabase } from "../../lib/supabase";
import { unwrap } from "../../lib/errors";
import type {
  Availability,
  CreateListingPayload,
  ListQuery,
  ListResponse,
  Listing,
  UpdateListingPayload,
} from "../../models/ListingModels";

export { ApiError } from "../../lib/errors";

/** Database row of public.listings */
export type ListingRow = {
  id: string;
  shop_id: string;
  name: string;
  reference: string;
  description: string;
  category_ids: string[];
  images: Listing["images"];
  price: number | string;
  vat_rate: number | string | null;
  stock: number | null;
  availability: Availability;
  discount: Listing["discount"] | null;
  custom_fields: Listing["customFields"];
  visible: boolean;
  hidden_fields: string[];
  created_at: string;
  updated_at: string;
};

export function rowToListing(r: ListingRow): Listing {
  return {
    id: r.id,
    user: r.shop_id,
    name: r.name,
    reference: r.reference,
    description: r.description,
    categories: r.category_ids ?? [],
    images: r.images ?? [],
    price: Number(r.price),
    stock: r.stock,
    vatRate: r.vat_rate === null ? null : Number(r.vat_rate),
    availability: r.availability,
    discount: r.discount ?? undefined,
    customFields: r.custom_fields ?? [],
    visible: r.visible,
    hiddenFields: r.hidden_fields ?? [],
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** Only the fields the database accepts, in snake_case. */
function toRow(p: CreateListingPayload | UpdateListingPayload): Partial<ListingRow> {
  const row: Partial<ListingRow> = {};
  if (p.name !== undefined) row.name = p.name;
  if (p.reference !== undefined) row.reference = p.reference ?? "";
  if (p.description !== undefined) row.description = p.description ?? "";
  if (p.categories !== undefined) row.category_ids = p.categories ?? [];
  if (p.images !== undefined) row.images = p.images ?? [];
  if (p.price !== undefined) row.price = Number(p.price) || 0;
  if (p.stock !== undefined) row.stock = p.stock;
  if (p.vatRate !== undefined) row.vat_rate = p.vatRate;
  if (p.availability !== undefined) row.availability = p.availability;
  if (p.discount !== undefined) row.discount = p.discount ?? null;
  if (p.customFields !== undefined) row.custom_fields = p.customFields ?? [];
  if (p.visible !== undefined) row.visible = p.visible;
  return row;
}

/** Strip characters that would break a PostgREST or() filter. */
function safeTerm(q: string): string {
  return q.replace(/[,()%*\\]/g, " ").trim();
}

export class ListingsService {
  async list(params: ListQuery = {}): Promise<ListResponse> {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.max(1, Math.min(100, params.limit ?? 20));
    const from = (page - 1) * limit;

    let query = supabase
      .from("listings")
      .select("*", { count: "exact" })
      .eq("shop_id", await myShopId())
      .order("created_at", { ascending: false })
      .range(from, from + limit - 1);

    const term = params.q ? safeTerm(params.q) : "";
    if (term) {
      query = query.or(
        `name.ilike.%${term}%,reference.ilike.%${term}%,description.ilike.%${term}%`
      );
    }
    const cats = Array.isArray(params.category)
      ? params.category
      : params.category
      ? [params.category]
      : [];
    if (cats.length) query = query.overlaps("category_ids", cats);
    if (params.availability) query = query.eq("availability", params.availability);
    if (typeof params.visible === "boolean") query = query.eq("visible", params.visible);

    const { data, count, error } = await query;
    const rows = unwrap({ data, error }) as ListingRow[];
    return { items: rows.map(rowToListing), total: count ?? rows.length, page, limit };
  }

  async getOne(id: string): Promise<Listing> {
    const row = unwrap(await supabase.from("listings").select("*").eq("id", id).single());
    return rowToListing(row as ListingRow);
  }

  async create(payload: CreateListingPayload): Promise<Listing> {
    const row = unwrap(
      await supabase.from("listings").insert(toRow(payload)).select("*").single()
    );
    return rowToListing(row as ListingRow);
  }

  async patch(id: string, payload: UpdateListingPayload): Promise<Listing> {
    const row = unwrap(
      await supabase.from("listings").update(toRow(payload)).eq("id", id).select("*").single()
    );
    return rowToListing(row as ListingRow);
  }

  async remove(id: string): Promise<Listing> {
    const row = unwrap(
      await supabase.from("listings").delete().eq("id", id).select("*").single()
    );
    return rowToListing(row as ListingRow);
  }

  async bulkDelete(ids: string[]): Promise<{ deleted: number }> {
    if (!ids.length) return { deleted: 0 };
    const rows = unwrap(await supabase.from("listings").delete().in("id", ids).select("id"));
    return { deleted: (rows as unknown[]).length };
  }

  async bulkVisibility(ids: string[], visible: boolean): Promise<{ updated: number }> {
    if (!ids.length) return { updated: 0 };
    const rows = unwrap(
      await supabase.from("listings").update({ visible }).in("id", ids).select("id")
    );
    return { updated: (rows as unknown[]).length };
  }

  async bulkAvailability(ids: string[], availability: Availability): Promise<{ updated: number }> {
    if (!ids.length) return { updated: 0 };
    const rows = unwrap(
      await supabase.from("listings").update({ availability }).in("id", ids).select("id")
    );
    return { updated: (rows as unknown[]).length };
  }

  async bulkCategories(
    ids: string[],
    categories: string[],
    mode: "set" | "add" | "remove" = "set"
  ): Promise<{ updated: number }> {
    if (!ids.length) return { updated: 0 };
    if (mode === "set") {
      const rows = unwrap(
        await supabase.from("listings").update({ category_ids: categories }).in("id", ids).select("id")
      );
      return { updated: (rows as unknown[]).length };
    }

    const current = unwrap(
      await supabase.from("listings").select("id, category_ids").in("id", ids)
    ) as { id: string; category_ids: string[] }[];

    let updated = 0;
    for (const r of current) {
      const set = new Set(r.category_ids ?? []);
      for (const c of categories) {
        if (mode === "add") set.add(c);
        else set.delete(c);
      }
      unwrap(
        await supabase.from("listings").update({ category_ids: [...set] }).eq("id", r.id).select("id")
      );
      updated++;
    }
    return { updated };
  }
}

const listingsService = new ListingsService();
export default listingsService;
