import { supabase, ASSETS_BUCKET } from "../../lib/supabase";
import { ApiError, unwrap } from "../../lib/errors";
import type { PaymentSettings, Shop, ShopPatch } from "../../models/ShopModels";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function normalizeShop(row: Shop): Shop {
  return {
    ...row,
    default_vat_rate: Number(row.default_vat_rate),
    timbre_fiscal: Number(row.timbre_fiscal),
    min_order_amount: Number(row.min_order_amount),
  };
}

async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new ApiError("You are signed out. Please log in again.", 401);
  return id;
}

export const shopService = {
  /** The signed in owner's shop (created automatically at signup). */
  async getMine(): Promise<Shop> {
    const uid = await currentUserId();
    const row = unwrap(
      await supabase.from("shops").select("*").eq("owner_id", uid).single()
    );
    return normalizeShop(row as Shop);
  },

  async update(patch: ShopPatch): Promise<Shop> {
    const uid = await currentUserId();
    const row = unwrap(
      await supabase.from("shops").update(patch).eq("owner_id", uid).select("*").single()
    );
    return normalizeShop(row as Shop);
  },

  /**
   * Upload an image to the public bucket under "<user id>/<folder>/".
   * Returns its public URL.
   */
  async uploadImage(file: File, folder: "listings" | "branding"): Promise<{ url: string; key: string }> {
    if (!IMAGE_TYPES.includes(file.type)) {
      throw new ApiError("Use a JPG, PNG, WebP or GIF image.");
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new ApiError("Images must be 5 MB or less.");
    }
    const uid = await currentUserId();
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const key = `${uid}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage
      .from(ASSETS_BUCKET)
      .upload(key, file, { cacheControl: "31536000", contentType: file.type, upsert: false });
    if (error) throw new ApiError(error.message);

    const { data } = supabase.storage.from(ASSETS_BUCKET).getPublicUrl(key);
    return { url: data.publicUrl, key };
  },

  async removeImage(key: string): Promise<void> {
    if (!key) return;
    await supabase.storage.from(ASSETS_BUCKET).remove([key]);
  },

  async getPaymentSettings(): Promise<PaymentSettings> {
    return unwrap(await supabase.rpc("get_payment_settings")) as PaymentSettings;
  },

  /** apiKey undefined keeps the stored key. */
  async setPaymentSettings(walletId: string, apiKey: string | undefined, sandbox: boolean): Promise<PaymentSettings> {
    return unwrap(
      await supabase.rpc("set_payment_settings", {
        p_wallet_id: walletId,
        p_api_key: apiKey === undefined || apiKey === "" ? null : apiKey,
        p_sandbox: sandbox,
      })
    ) as PaymentSettings;
  },
};

export default shopService;
