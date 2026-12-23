export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "preparing",
  "shipped",
  "delivered",
  "returned",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type PaymentMethod = "cod" | "online" | "bank_transfer";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export const ORDER_SOURCES = [
  "storefront",
  "whatsapp",
  "facebook",
  "instagram",
  "phone",
  "in_store",
] as const;
export type OrderSource = (typeof ORDER_SOURCES)[number];

/** Allowed moves, same rules as orders_on_status_change() in SQL. */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  new: ["confirmed", "preparing", "shipped", "cancelled"],
  confirmed: ["preparing", "shipped", "cancelled", "new"],
  preparing: ["shipped", "cancelled", "confirmed"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  returned: [],
  cancelled: ["new"],
};

export type OrderItem = {
  id: string;
  order_id: string;
  listing_id: string | null;
  name: string;
  reference: string;
  image_url: string;
  unit_price: number;
  quantity: number;
  vat_rate: number;
  line_total: number;
};

export type Order = {
  id: string;
  shop_id: string;
  number: number;
  status: OrderStatus;
  source: OrderSource;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_ref: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  governorate: string | null;
  city: string;
  address: string;
  note: string;
  internal_note: string;
  carrier: string;
  tracking_number: string;
  subtotal: number;
  discount_amount: number;
  delivery_fee: number;
  total: number;
  promo_code: string | null;
  status_history: { from: OrderStatus | null; to: OrderStatus; at: string }[];
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  invoices?: { id: string; number: string }[];
};

/** Columns an owner may edit (see column grants in SQL). */
export type OrderPatch = Partial<
  Pick<
    Order,
    | "status"
    | "payment_status"
    | "internal_note"
    | "carrier"
    | "tracking_number"
    | "customer_name"
    | "customer_phone"
    | "customer_email"
    | "governorate"
    | "city"
    | "address"
    | "note"
  >
>;

export type PlaceOrderInput = {
  slug: string;
  customer: {
    name: string;
    phone?: string;
    email?: string;
    governorate?: string;
    city?: string;
    address?: string;
    note?: string;
  };
  items: { listing_id: string; quantity: number }[];
  paymentMethod?: PaymentMethod;
  promoCode?: string | null;
  source?: OrderSource;
};

export type PlaceOrderResult = {
  id: string;
  number: number;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  payment_method: PaymentMethod;
};

export type OrderReceipt = {
  id: string;
  number: number;
  status: OrderStatus;
  created_at: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  customer_name: string;
  governorate: string | null;
  subtotal: number;
  discount_amount: number;
  delivery_fee: number;
  total: number;
  shop: { slug: string; name: string; whatsapp: string; phone: string; currency: string; bank_rib: string };
  items: { name: string; quantity: number; unit_price: number; line_total: number; image_url: string }[];
};

export type InvoiceLine = {
  name: string;
  reference: string;
  quantity: number;
  unit_price: number;
  vat_rate: number;
  total_ht: number;
  total_vat: number;
  total_ttc: number;
};

export type Invoice = {
  id: string;
  shop_id: string;
  order_id: string | null;
  number: string;
  issued_at: string;
  seller: {
    name: string;
    shop_name: string;
    matricule_fiscal: string;
    address: string;
    city: string;
    governorate: string | null;
    phone: string;
    email: string;
    vat_registered: boolean;
    currency: string;
  };
  customer: {
    name: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    governorate: string | null;
  };
  lines: InvoiceLine[];
  vat_breakdown: { rate: number; base: number; vat: number }[];
  total_ht: number;
  total_vat: number;
  total_ttc: number;
  timbre_fiscal: number;
  net_to_pay: number;
  created_at: string;
  orders?: { number: number } | null;
};

export type DashboardStats = {
  period_days: number;
  orders: number;
  pending: number;
  to_confirm: number;
  in_delivery: number;
  revenue: number;
  cash_to_collect: number;
  average_basket: number;
  return_rate: number;
  by_day: { day: string; orders: number; revenue: number }[];
  by_status: Partial<Record<OrderStatus, number>>;
  by_governorate: { governorate: string; orders: number }[];
  top_products: { name: string; quantity: number; revenue: number }[];
  low_stock: { id: string; name: string; stock: number }[];
};
