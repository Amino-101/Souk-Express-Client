import type { Lang } from "../i18n/dictionaries";
import type { WorkingDays, WorkingHours } from "./GeneralSettingsModels";

export type Shop = {
  id: string;
  owner_id: string;
  slug: string;
  published: boolean;

  name: string;
  tagline: string;
  about: string;
  logo_url: string;
  primary_color: string;
  language: Lang;
  currency: string;

  phone: string;
  whatsapp: string;
  email: string;
  facebook_url: string;
  instagram_url: string;
  tiktok_url: string;

  online: boolean;
  address: string;
  city: string;
  governorate: string | null;
  location: string;
  works_24_7: boolean;
  working_hours: WorkingHours;
  working_days: WorkingDays;

  mailing_name: string;
  mailing_address: string;

  legal_name: string;
  matricule_fiscal: string;
  vat_registered: boolean;
  default_vat_rate: number;
  prices_include_vat: boolean;
  timbre_fiscal: number;
  invoice_prefix: string;

  cod_enabled: boolean;
  online_payment_enabled: boolean;
  bank_transfer_enabled: boolean;
  bank_rib: string;
  min_order_amount: number;

  created_at: string;
  updated_at: string;
};

/** Columns an owner may change. */
export type ShopPatch = Partial<
  Omit<Shop, "id" | "owner_id" | "created_at" | "updated_at">
>;

export type DeliveryZone = {
  shop_id: string;
  governorate: string;
  enabled: boolean;
  fee: number;
  free_over: number | null;
  eta: string;
};

export type PromoCode = {
  id: string;
  shop_id: string;
  code: string;
  type: "PERCENT" | "AMOUNT";
  value: number;
  min_order: number;
  max_uses: number | null;
  used_count: number;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
  created_at: string;
};

export type PaymentSettings = {
  konnect_wallet_id: string;
  konnect_sandbox: boolean;
  has_konnect_api_key: boolean;
};

/** Public storefront payload from get_storefront(). */
export type Storefront = Pick<
  Shop,
  | "id" | "slug" | "name" | "tagline" | "about" | "logo_url" | "primary_color"
  | "language" | "currency" | "phone" | "whatsapp" | "email"
  | "facebook_url" | "instagram_url" | "tiktok_url" | "online" | "address"
  | "city" | "governorate" | "works_24_7" | "working_hours" | "working_days"
  | "cod_enabled" | "online_payment_enabled" | "bank_transfer_enabled"
  | "bank_rib" | "min_order_amount" | "published"
> & {
  categories: { id: string; name: string }[];
  delivery_zones: { governorate: string; fee: number; free_over: number | null; eta: string }[];
};
