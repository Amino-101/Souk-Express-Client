import { createContext, useContext } from "react";
import type { Storefront } from "../models/ShopModels";
import type { Listing } from "../models/ListingModels";

export type CartLine = { listing_id: string; quantity: number };

export type StoreCtx = {
  store: Storefront;
  listings: Listing[];
  cart: CartLine[];
  addToCart: (id: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  money: (n: number | null | undefined) => string;
};

export const StoreContext = createContext<StoreCtx | undefined>(undefined);

export function useStore(): StoreCtx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within the storefront layout");
  return ctx;
}

/** Same rule as listing_effective_price() in SQL, for display only. */
export function effectivePrice(l: Listing, now = new Date()): number {
  const d = l.discount;
  if (!d) return l.price;
  if (d.startsAt && new Date(d.startsAt) > now) return l.price;
  if (d.endsAt && new Date(d.endsAt) < now) return l.price;
  const v = Number(d.value) || 0;
  const p = d.type === "PERCENT" ? l.price * (1 - v / 100) : l.price - v;
  return Math.max(0, Math.round(p * 1000) / 1000);
}

export function canBuy(l: Listing): boolean {
  return l.availability === "available" && (l.stock === null || l.stock === undefined || l.stock > 0);
}
