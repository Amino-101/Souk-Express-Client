import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import listingsService, { ApiError } from "../services/Listings/listingService";
import { useAuth } from "./useAuth";
import type {
  Listing,
  ListQuery,
  ListResponse,
  CreateListingPayload,
  UpdateListingPayload,
  Availability,
} from "../models/ListingModels";

const keys = {
  root: ["listings"] as const,
  list: (params?: ListQuery) => ["listings", "list", params ?? null] as const,
  byId: (id: string) => ["listings", "byId", id] as const,
};

function useWithAuthRetry() {
  const { refreshAccessToken } = useAuth();
  return async function withAuthRetry<T>(op: () => Promise<T>): Promise<T> {
    try {
      return await op();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        await refreshAccessToken();
        return await op();
      }
      throw e;
    }
  };
}

export function useListingsList(params?: ListQuery) {
  const withAuthRetry = useWithAuthRetry();
  return useQuery<ListResponse>({
    queryKey: keys.list(params),
    queryFn: () => withAuthRetry(() => listingsService.list(params)),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useListing(id?: string) {
  const withAuthRetry = useWithAuthRetry();
  return useQuery<Listing | null>({
    queryKey: id ? keys.byId(id) : ["listings", "byId", "nil"],
    queryFn: () =>
      id
        ? withAuthRetry(() => listingsService.getOne(id))
        : Promise.resolve(null),
    enabled: Boolean(id),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useCreateListing() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (payload: CreateListingPayload) =>
      withAuthRetry(() => listingsService.create(payload)),
    onSuccess: (created) => {
      qc.setQueryData<Listing>(keys.byId(created.id), created);
      qc.invalidateQueries({ queryKey: keys.root });
    },
  });
}

export function useUpdateListing() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (args: { id: string; patch: UpdateListingPayload }) =>
      withAuthRetry(() => listingsService.patch(args.id, args.patch)),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: keys.byId(id) });
      const prev = qc.getQueryData<Listing>(keys.byId(id));
      if (prev) {
        const optimistic: Listing = { ...prev, ...patch, id: prev.id };
        qc.setQueryData<Listing>(keys.byId(id), optimistic);
      }
      return { prev, id };
    },
    onError: (_err, { id }, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.byId(id), ctx.prev);
    },
    onSettled: (_data, _err, { id }) => {
      qc.invalidateQueries({ queryKey: keys.byId(id) });
      qc.invalidateQueries({ queryKey: keys.root });
    },
  });
}

export function useDeleteListing() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (id: string) => withAuthRetry(() => listingsService.remove(id)),
    onMutate: async (id) => {
      await Promise.all([
        qc.cancelQueries({ queryKey: keys.byId(id) }),
        qc.cancelQueries({ queryKey: keys.root }),
      ]);
      const prev = qc.getQueryData<Listing>(keys.byId(id));
      qc.removeQueries({ queryKey: keys.byId(id) });
      return { prev, id };
    },
    onError: (_err, id, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.byId(id), ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.root });
    },
  });
}

export function useBulkDeleteListings() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (ids: string[]) =>
      withAuthRetry(() => listingsService.bulkDelete(ids)),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: keys.root });
      ids.forEach((id) => qc.removeQueries({ queryKey: keys.byId(id) }));
      return { ids };
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.root });
    },
  });
}

export function useBulkVisibilityListings() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (args: { ids: string[]; visible: boolean }) =>
      withAuthRetry(() =>
        listingsService.bulkVisibility(args.ids, args.visible)
      ),
    onSettled: (_, __, { ids }) => {
      ids.forEach((id) => qc.invalidateQueries({ queryKey: keys.byId(id) }));
      qc.invalidateQueries({ queryKey: keys.root });
    },
  });
}

export function useBulkAvailabilityListings() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (args: { ids: string[]; availability: Availability }) =>
      withAuthRetry(() =>
        listingsService.bulkAvailability(args.ids, args.availability)
      ),
    onSettled: (_, __, { ids }) => {
      ids.forEach((id) => qc.invalidateQueries({ queryKey: keys.byId(id) }));
      qc.invalidateQueries({ queryKey: keys.root });
    },
  });
}

export function useBulkCategoriesListings() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (args: {
      ids: string[];
      categories: string[];
      mode?: "set" | "add" | "remove";
    }) =>
      withAuthRetry(() =>
        listingsService.bulkCategories(
          args.ids,
          args.categories,
          args.mode ?? "set"
        )
      ),
    onSettled: (_, __, { ids }) => {
      ids.forEach((id) => qc.invalidateQueries({ queryKey: keys.byId(id) }));
      qc.invalidateQueries({ queryKey: keys.root });
    },
  });
}

export const listingsQueryKeys = keys;
