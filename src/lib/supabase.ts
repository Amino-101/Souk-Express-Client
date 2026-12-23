import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

/** False until .env.local holds the Supabase URL and public key. */
export const supabaseConfigured = Boolean(url && key);

export const supabase = createClient(
  url || "http://localhost:54321",
  key || "missing-key",
  { auth: { persistSession: true, autoRefreshToken: true } }
);

/** Optional Node API used for Konnect online payments. */
export const PAYMENT_API_URL = (
  (import.meta.env.VITE_PAYMENT_API_URL as string | undefined) || ""
).replace(/\/+$/, "");

export const ASSETS_BUCKET = "shop-assets";
