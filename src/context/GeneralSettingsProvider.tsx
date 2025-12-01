import React, { useCallback, useEffect, useMemo, useReducer } from "react";
import GeneralSettingsContext, {
  type GeneralSettingsContextValue,
} from "./GeneralSettingsContext";
import generalSettingsService, {
  ApiError,
} from "../services/GeneralSettings/generalSettingsService";
import type {
  User,
  WorkingHours,
  WorkingDays,
  MailingInfo,
} from "../models/GeneralSettingsModels";
import { useAuth } from "../hooks/useAuth";

// ---------- State / Reducer ----------
type State = {
  user: User | null;
  loading: boolean;
  error: string | null;
};

type Action =
  | { type: "START" }
  | { type: "SUCCESS"; payload: User | null }
  | { type: "ERROR"; payload: string }
  | { type: "CLEAR_ERROR" }
  | { type: "PATCH_USER"; payload: Partial<User> };

const initialState: State = {
  user: null,
  loading: false,
  error: null,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "START":
      return { ...state, loading: true, error: null };
    case "SUCCESS":
      return { user: action.payload, loading: false, error: null };
    case "ERROR":
      return { ...state, loading: false, error: action.payload };
    case "CLEAR_ERROR":
      return { ...state, error: null };
    case "PATCH_USER":
      return state.user
        ? { ...state, user: { ...state.user, ...action.payload } as User }
        : state;
    default:
      return state;
  }
}

// ---------- Provider ----------
type Props = {
  children: React.ReactNode;
  autoFetch?: boolean; // fetch when authenticated
};

export default function GeneralSettingsProvider({
  children,
  autoFetch = true,
}: Props) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // From your AuthContext
  const {
    isAuthenticated,
    loading: authLoading,
    refreshAccessToken,
  } = useAuth();

  // Helper: run an API op, retry once on 401 by refreshing token
  const withAuthRetry = useCallback(
    async <T,>(op: () => Promise<T>): Promise<T> => {
      try {
        return await op();
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          // Attempt token refresh once
          await refreshAccessToken();
          return await op();
        }
        throw e;
      }
    },
    [refreshAccessToken]
  );

  const refresh = useCallback(async () => {
    dispatch({ type: "START" });
    try {
      const me = await withAuthRetry(() => generalSettingsService.getMe());
      dispatch({ type: "SUCCESS", payload: me });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to load settings";
      dispatch({ type: "ERROR", payload: msg });
    }
  }, [withAuthRetry]);

  useEffect(() => {
    if (!autoFetch) return;
    // Wait until AuthProvider finished loading
    if (authLoading) return;
    if (!isAuthenticated) return;
    void refresh();
  }, [autoFetch, authLoading, isAuthenticated, refresh]);

  const clearError = useCallback(() => {
    dispatch({ type: "CLEAR_ERROR" });
  }, []);

  // ---------- Update Actions with retry ----------
  const updateMarketplaceName = useCallback(
    async (marketplaceName: string) => {
      try {
        const updated = await withAuthRetry(() =>
          generalSettingsService.updateMarketplaceName(marketplaceName)
        );
        dispatch({
          type: "PATCH_USER",
          payload: {
            marketplaceName: updated.marketplaceName,
            mailingName: updated.mailingName,
          },
        });
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : "Failed to update marketplace name";
        dispatch({ type: "ERROR", payload: msg });
        throw e;
      }
    },
    [withAuthRetry]
  );

  const updateMarketplaceCurrency = useCallback(
    async (marketplaceCurrency: string) => {
      try {
        const updated = await withAuthRetry(() =>
          generalSettingsService.updateMarketplaceCurrency(marketplaceCurrency)
        );
        dispatch({
          type: "PATCH_USER",
          payload: { marketplaceCurrency: updated.marketplaceCurrency },
        });
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : "Failed to update currency";
        dispatch({ type: "ERROR", payload: msg });
        throw e;
      }
    },
    [withAuthRetry]
  );

  const updateMarketplaceLanguage = useCallback(
    async (marketplaceLanguage: User["marketplaceLanguage"]) => {
      try {
        const updated = await withAuthRetry(() =>
          generalSettingsService.updateMarketplaceLanguage(marketplaceLanguage)
        );
        dispatch({
          type: "PATCH_USER",
          payload: { marketplaceLanguage: updated.marketplaceLanguage },
        });
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : "Failed to update language";
        dispatch({ type: "ERROR", payload: msg });
        throw e;
      }
    },
    [withAuthRetry]
  );

  const updateWorkingHours = useCallback(
    async (hours: WorkingHours) => {
      try {
        const updated = await withAuthRetry(() =>
          generalSettingsService.updateWorkingHours(hours)
        );
        dispatch({
          type: "PATCH_USER",
          payload: { marketplaceWorkingHours: updated.marketplaceWorkingHours },
        });
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : "Failed to update working hours";
        dispatch({ type: "ERROR", payload: msg });
        throw e;
      }
    },
    [withAuthRetry]
  );

  const updateIs24_7 = useCallback(
    async (marketplaceWorks24_7: boolean) => {
      try {
        const updated = await withAuthRetry(() =>
          generalSettingsService.updateIs24_7(marketplaceWorks24_7)
        );
        dispatch({
          type: "PATCH_USER",
          payload: {
            marketplaceWorks24_7: updated.marketplaceWorks24_7,
            marketplaceWorkingHours: updated.marketplaceWorkingHours,
          },
        });
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : "Failed to update 24/7 status";
        dispatch({ type: "ERROR", payload: msg });
        throw e;
      }
    },
    [withAuthRetry]
  );

  const updateWorkingDays = useCallback(
    async (days: WorkingDays) => {
      try {
        const updated = await withAuthRetry(() =>
          generalSettingsService.updateWorkingDays(days)
        );
        dispatch({
          type: "PATCH_USER",
          payload: { marketplaceWorkingDays: updated.marketplaceWorkingDays },
        });
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : "Failed to update working days";
        dispatch({ type: "ERROR", payload: msg });
        throw e;
      }
    },
    [withAuthRetry]
  );

  const updateLocation = useCallback(
    async (location: string) => {
      try {
        const updated = await withAuthRetry(() =>
          generalSettingsService.updateLocation(location)
        );
        dispatch({
          type: "PATCH_USER",
          payload: { location: updated.location },
        });
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : "Failed to update location";
        dispatch({ type: "ERROR", payload: msg });
        throw e;
      }
    },
    [withAuthRetry]
  );

  const updateIsOnline = useCallback(
    async (online: boolean) => {
      try {
        const updated = await withAuthRetry(() =>
          generalSettingsService.updateIsOnline(online)
        );
        dispatch({
          type: "PATCH_USER",
          payload: { online: updated.online, location: updated.location },
        });
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : "Failed to update online status";
        dispatch({ type: "ERROR", payload: msg });
        throw e;
      }
    },
    [withAuthRetry]
  );

  const updateMailingInfo = useCallback(
    async (info: MailingInfo) => {
      try {
        const updated = await withAuthRetry(() =>
          generalSettingsService.updateMailingInfo(info)
        );
        dispatch({
          type: "PATCH_USER",
          payload: {
            mailingName: updated.mailingName,
            mailingAddress: updated.mailingAddress,
          },
        });
      } catch (e) {
        const msg =
          e instanceof Error ? e.message : "Failed to update mailing info";
        dispatch({ type: "ERROR", payload: msg });
        throw e;
      }
    },
    [withAuthRetry]
  );

  const value: GeneralSettingsContextValue = useMemo(
    () => ({
      user: state.user,
      loading: state.loading,
      error: state.error,
      refresh,
      clearError,

      updateMarketplaceName,
      updateMarketplaceCurrency,
      updateMarketplaceLanguage,
      updateWorkingHours,
      updateIs24_7,
      updateWorkingDays,
      updateLocation,
      updateIsOnline,
      updateMailingInfo,
    }),
    [
      state.user,
      state.loading,
      state.error,
      refresh,
      clearError,
      updateMarketplaceName,
      updateMarketplaceCurrency,
      updateMarketplaceLanguage,
      updateWorkingHours,
      updateIs24_7,
      updateWorkingDays,
      updateLocation,
      updateIsOnline,
      updateMailingInfo,
    ]
  );

  return (
    <GeneralSettingsContext.Provider value={value}>
      {children}
    </GeneralSettingsContext.Provider>
  );
}
