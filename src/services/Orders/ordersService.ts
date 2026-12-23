import { supabase } from "../../lib/supabase";
import { unwrap } from "../../lib/errors";
import type {
  DashboardStats,
  Invoice,
  Order,
  OrderPatch,
  OrderStatus,
  PlaceOrderInput,
  PlaceOrderResult,
} from "../../models/OrderModels";

const NUMERIC_ORDER_KEYS = ["subtotal", "discount_amount", "delivery_fee", "total"] as const;

function normalizeOrder(o: Order): Order {
  const out = { ...o };
  for (const k of NUMERIC_ORDER_KEYS) out[k] = Number(o[k]);
  // one-to-one embeds come back as an object (or null) instead of an array
  const inv = o.invoices as unknown;
  out.invoices = Array.isArray(inv) ? inv : inv ? [inv as { id: string; number: string }] : [];
  if (o.order_items) {
    out.order_items = o.order_items.map((i) => ({
      ...i,
      unit_price: Number(i.unit_price),
      line_total: Number(i.line_total),
      vat_rate: Number(i.vat_rate),
    }));
  }
  return out;
}

export type OrdersQuery = {
  status?: OrderStatus | "all" | "open";
  q?: string;
  page?: number;
  limit?: number;
};

export const ordersService = {
  async list(params: OrdersQuery = {}): Promise<{ items: Order[]; total: number; page: number; limit: number }> {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.max(1, Math.min(100, params.limit ?? 25));
    const from = (page - 1) * limit;

    let query = supabase
      .from("orders")
      .select("*, order_items(*), invoices(id, number)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, from + limit - 1);

    if (params.status === "open") {
      query = query.in("status", ["new", "confirmed", "preparing", "shipped"]);
    } else if (params.status && params.status !== "all") {
      query = query.eq("status", params.status);
    }

    const term = (params.q ?? "").replace(/[,()%*\\]/g, " ").trim();
    if (term) {
      const digits = term.replace(/\D/g, "");
      const parts = [`customer_name.ilike.%${term}%`];
      if (digits.length >= 3) parts.push(`customer_phone.ilike.%${digits.slice(-8)}%`);
      if (/^\d{1,9}$/.test(term)) parts.push(`number.eq.${term}`);
      query = query.or(parts.join(","));
    }

    const { data, count, error } = await query;
    const rows = unwrap({ data, error }) as Order[];
    return { items: rows.map(normalizeOrder), total: count ?? rows.length, page, limit };
  },

  async get(id: string): Promise<Order> {
    const row = unwrap(
      await supabase
        .from("orders")
        .select("*, order_items(*), invoices(id, number)")
        .eq("id", id)
        .single()
    );
    return normalizeOrder(row as Order);
  },

  async update(id: string, patch: OrderPatch): Promise<Order> {
    const row = unwrap(
      await supabase
        .from("orders")
        .update(patch)
        .eq("id", id)
        .select("*, order_items(*), invoices(id, number)")
        .single()
    );
    return normalizeOrder(row as Order);
  },

  async remove(id: string): Promise<void> {
    unwrap(await supabase.from("orders").delete().eq("id", id).select("id"));
  },

  /** Storefront checkout, or an order the owner records (WhatsApp, phone, in store). */
  async place(input: PlaceOrderInput): Promise<PlaceOrderResult> {
    const res = unwrap(
      await supabase.rpc("place_order", {
        p_slug: input.slug,
        p_customer: input.customer,
        p_items: input.items,
        p_payment_method: input.paymentMethod ?? "cod",
        p_promo_code: input.promoCode || null,
        p_source: input.source ?? "storefront",
      })
    ) as PlaceOrderResult;
    return {
      ...res,
      subtotal: Number(res.subtotal),
      discount: Number(res.discount),
      delivery_fee: Number(res.delivery_fee),
      total: Number(res.total),
    };
  },

  async dashboard(days = 30): Promise<DashboardStats> {
    return unwrap(await supabase.rpc("dashboard_stats", { p_days: days })) as DashboardStats;
  },
};

export const invoicesService = {
  async list(): Promise<Invoice[]> {
    return unwrap(
      await supabase
        .from("invoices")
        .select("*, orders(number)")
        .order("created_at", { ascending: false })
        .limit(500)
    ) as Invoice[];
  },

  async get(id: string): Promise<Invoice> {
    return unwrap(
      await supabase.from("invoices").select("*, orders(number)").eq("id", id).single()
    ) as Invoice;
  },

  /** Creates the invoice of an order, or returns the existing one. */
  async createForOrder(orderId: string): Promise<Invoice> {
    return unwrap(await supabase.rpc("create_invoice", { p_order_id: orderId })) as Invoice;
  },
};
