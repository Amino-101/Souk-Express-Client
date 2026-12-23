import { myShopId } from "./currentShop";
import { supabase } from "../../lib/supabase";
import { unwrap } from "../../lib/errors";
import type { DeliveryZone, PromoCode } from "../../models/ShopModels";

export const deliveryService = {
  async list(): Promise<DeliveryZone[]> {
    const rows = unwrap(
      await supabase.from("delivery_zones").select("*").eq("shop_id", await myShopId())
    ) as DeliveryZone[];
    return rows.map((z) => ({
      ...z,
      fee: Number(z.fee),
      free_over: z.free_over === null ? null : Number(z.free_over),
    }));
  },

  async saveAll(zones: DeliveryZone[]): Promise<void> {
    unwrap(
      await supabase
        .from("delivery_zones")
        .upsert(
          zones.map((z) => ({
            shop_id: z.shop_id,
            governorate: z.governorate,
            enabled: z.enabled,
            fee: z.fee,
            free_over: z.free_over,
            eta: z.eta,
          }))
        )
        .select("governorate")
    );
  },
};

export type PromoInput = Omit<PromoCode, "id" | "shop_id" | "used_count" | "created_at">;

export const promoService = {
  async list(): Promise<PromoCode[]> {
    const rows = unwrap(
      await supabase.from("promo_codes").select("*").order("created_at", { ascending: false })
    ) as PromoCode[];
    return rows.map((p) => ({ ...p, value: Number(p.value), min_order: Number(p.min_order) }));
  },

  async create(input: PromoInput): Promise<PromoCode> {
    return unwrap(
      await supabase
        .from("promo_codes")
        .insert({ ...input, code: input.code.trim().toUpperCase() })
        .select("*")
        .single()
    ) as PromoCode;
  },

  async update(id: string, patch: Partial<PromoInput>): Promise<PromoCode> {
    const p = patch.code ? { ...patch, code: patch.code.trim().toUpperCase() } : patch;
    return unwrap(
      await supabase.from("promo_codes").update(p).eq("id", id).select("*").single()
    ) as PromoCode;
  },

  async remove(id: string): Promise<void> {
    unwrap(await supabase.from("promo_codes").delete().eq("id", id).select("id"));
  },
};
