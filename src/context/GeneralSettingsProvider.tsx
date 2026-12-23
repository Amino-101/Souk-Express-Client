import React, { useCallback, useEffect, useMemo, useState } from "react";
import GeneralSettingsContext, {
  type GeneralSettingsContextValue,
} from "./GeneralSettingsContext";
import generalSettingsService, {
  shopToUser,
} from "../services/GeneralSettings/generalSettingsService";
import shopService from "../services/Shop/shopService";
import type { Shop, ShopPatch } from "../models/ShopModels";
import { useAuth } from "../hooks/useAuth";

type Props = {
  children: React.ReactNode;
};

export default function GeneralSettingsProvider({ children }: Props) {
  const { isAuthenticated, loading: authLoading, user: authUser } = useAuth();
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setShop(await shopService.getMine());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setShop(null);
      return;
    }
    void refresh();
  }, [authLoading, isAuthenticated, authUser?.id, refresh]);

  /** Run an update, keep the returned row, surface errors. */
  const run = useCallback(async (op: () => Promise<Shop>): Promise<Shop> => {
    try {
      const next = await op();
      setShop(next);
      setError(null);
      return next;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
      throw e;
    }
  }, []);

  const value: GeneralSettingsContextValue = useMemo(() => {
    const s = generalSettingsService;
    const v = (op: () => Promise<Shop>) => async () => {
      await run(op);
    };
    return {
      shop,
      user: shop ? shopToUser(shop) : null,
      loading,
      error,
      refresh,
      clearError: () => setError(null),
      updateShop: (patch: ShopPatch) => run(() => shopService.update(patch)),
      updateMarketplaceName: (name) => v(() => s.updateMarketplaceName(name))(),
      updateMarketplaceCurrency: (c) => v(() => s.updateMarketplaceCurrency(c))(),
      updateMarketplaceLanguage: (l) => v(() => s.updateMarketplaceLanguage(l))(),
      updateWorkingHours: (h) => v(() => s.updateWorkingHours(h))(),
      updateIs24_7: (b) => v(() => s.updateIs24_7(b))(),
      updateWorkingDays: (d) => v(() => s.updateWorkingDays(d))(),
      updateLocation: (l) => v(() => s.updateLocation(l))(),
      updateIsOnline: (o) => v(() => s.updateIsOnline(o))(),
      updateMailingInfo: (i) => v(() => s.updateMailingInfo(i))(),
    };
  }, [shop, loading, error, refresh, run]);

  return (
    <GeneralSettingsContext.Provider value={value}>
      {children}
    </GeneralSettingsContext.Provider>
  );
}
