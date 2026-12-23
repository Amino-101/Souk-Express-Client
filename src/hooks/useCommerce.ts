import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ordersService, invoicesService, type OrdersQuery } from "../services/Orders/ordersService";
import { deliveryService, promoService, type PromoInput } from "../services/Shop/commerceService";
import shopService from "../services/Shop/shopService";
import type { OrderPatch, PlaceOrderInput } from "../models/OrderModels";
import type { DeliveryZone } from "../models/ShopModels";

const keys = {
  orders: ["orders"] as const,
  ordersList: (q: OrdersQuery) => ["orders", "list", q] as const,
  order: (id: string) => ["orders", "one", id] as const,
  dashboard: (days: number) => ["dashboard", days] as const,
  invoices: ["invoices"] as const,
  invoice: (id: string) => ["invoices", id] as const,
  delivery: ["delivery-zones"] as const,
  promos: ["promo-codes"] as const,
  payments: ["payment-settings"] as const,
};

// ---------- orders ----------
export function useOrdersList(q: OrdersQuery) {
  return useQuery({
    queryKey: keys.ordersList(q),
    queryFn: () => ordersService.list(q),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    refetchInterval: 60_000, // new storefront orders show up on their own
  });
}

export function useOrder(id: string | undefined) {
  return useQuery({
    queryKey: keys.order(id ?? ""),
    queryFn: () => ordersService.get(id as string),
    enabled: Boolean(id),
  });
}

export function useUpdateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: string; patch: OrderPatch }) => ordersService.update(args.id, args.patch),
    onSuccess: (order) => {
      qc.setQueryData(keys.order(order.id), order);
      qc.invalidateQueries({ queryKey: keys.orders });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

export function useDeleteOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => ordersService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.orders });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function usePlaceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PlaceOrderInput) => ordersService.place(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.orders });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

export function useDashboard(days: number) {
  return useQuery({
    queryKey: keys.dashboard(days),
    queryFn: () => ordersService.dashboard(days),
    staleTime: 30_000,
  });
}

// ---------- invoices ----------
export function useInvoices() {
  return useQuery({ queryKey: keys.invoices, queryFn: () => invoicesService.list() });
}

export function useInvoice(id: string | undefined) {
  return useQuery({
    queryKey: keys.invoice(id ?? ""),
    queryFn: () => invoicesService.get(id as string),
    enabled: Boolean(id),
  });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) => invoicesService.createForOrder(orderId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.invoices });
      qc.invalidateQueries({ queryKey: keys.orders });
    },
  });
}

// ---------- delivery ----------
export function useDeliveryZones() {
  return useQuery({ queryKey: keys.delivery, queryFn: () => deliveryService.list() });
}

export function useSaveDeliveryZones() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (zones: DeliveryZone[]) => deliveryService.saveAll(zones),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.delivery }),
  });
}

// ---------- promo codes ----------
export function usePromoCodes() {
  return useQuery({ queryKey: keys.promos, queryFn: () => promoService.list() });
}

export function useSavePromoCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id?: string; input: PromoInput }) =>
      args.id ? promoService.update(args.id, args.input) : promoService.create(args.input),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.promos }),
  });
}

export function useTogglePromoCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: string; active: boolean }) =>
      promoService.update(args.id, { active: args.active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.promos }),
  });
}

export function useDeletePromoCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => promoService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.promos }),
  });
}

// ---------- payments ----------
export function usePaymentSettings() {
  return useQuery({ queryKey: keys.payments, queryFn: () => shopService.getPaymentSettings() });
}

export function useSavePaymentSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { walletId: string; apiKey?: string; sandbox: boolean }) =>
      shopService.setPaymentSettings(args.walletId, args.apiKey, args.sandbox),
    onSuccess: (data) => qc.setQueryData(keys.payments, data),
  });
}
