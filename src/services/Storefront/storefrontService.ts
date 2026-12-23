import { supabase, PAYMENT_API_URL } from "../../lib/supabase";
import { ApiError, unwrap } from "../../lib/errors";
import type { Storefront } from "../../models/ShopModels";
import type { Listing } from "../../models/ListingModels";
import type { OrderReceipt } from "../../models/OrderModels";
import { rowToListing, type ListingRow } from "../Listings/listingService";

/** Public, anonymous reads for the customer facing store. */
export const storefrontService = {
  async get(slug: string): Promise<Storefront | null> {
    const res = unwrap(await supabase.rpc("get_storefront", { p_slug: slug })) as Storefront | null;
    if (!res) return null;
    return {
      ...res,
      min_order_amount: Number(res.min_order_amount),
      delivery_zones: (res.delivery_zones ?? []).map((z) => ({
        ...z,
        fee: Number(z.fee),
        free_over: z.free_over === null ? null : Number(z.free_over),
      })),
    };
  },

  /** Visible listings of a shop (RLS returns only what visitors may see). */
  async listings(shopId: string): Promise<Listing[]> {
    const rows = unwrap(
      await supabase
        .from("listings")
        .select("*")
        .eq("shop_id", shopId)
        .eq("visible", true)
        .order("created_at", { ascending: false })
        .limit(500)
    ) as ListingRow[];
    return rows.map(rowToListing);
  },

  async checkPromo(
    slug: string,
    code: string,
    subtotal: number
  ): Promise<{ valid: boolean; amount?: number; code?: string; reason?: string; min_order?: number }> {
    const r = unwrap(
      await supabase.rpc("check_promo_code", { p_slug: slug, p_code: code, p_subtotal: subtotal })
    ) as { valid: boolean; amount?: number; code?: string; reason?: string; min_order?: number };
    return { ...r, amount: r.amount !== undefined ? Number(r.amount) : undefined };
  },

  async receipt(orderId: string): Promise<OrderReceipt | null> {
    return unwrap(
      await supabase.rpc("get_order_receipt", { p_order_id: orderId })
    ) as OrderReceipt | null;
  },
};

export const paymentService = {
  available: Boolean(PAYMENT_API_URL),

  /** Ask the payment server for a Konnect payment page for this order. */
  async startKonnect(orderId: string): Promise<string> {
    if (!PAYMENT_API_URL) throw new ApiError("Online payment is not available.");
    const res = await fetch(`${PAYMENT_API_URL}/payments/konnect/init`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      message?: string;
      data?: { payUrl?: string };
    };
    if (!res.ok || !body.data?.payUrl) {
      throw new ApiError(body.message || "Online payment failed to start.", res.status);
    }
    return body.data.payUrl;
  },
};
