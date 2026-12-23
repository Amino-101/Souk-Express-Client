import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import listingBlueprintService, {
  ApiError,
} from "../services/Listings/listingBlueprintService";
import { useAuth } from "../hooks/useAuth";
import type {
  ListingBlueprint,
  DefaultCustomField,
  PatchHiddenBody,
} from "../models/BlueprintModels";

const keys = {
  root: ["listingBlueprint"] as const,
  effective: ["listingBlueprint", "effective"] as const,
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

export function useBlueprint() {
  const withAuthRetry = useWithAuthRetry();

  return useQuery({
    queryKey: keys.root,
    queryFn: () => withAuthRetry(() => listingBlueprintService.get()),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

export function useEffectiveBlueprint() {
  const withAuthRetry = useWithAuthRetry();

  return useQuery({
    queryKey: keys.effective,
    queryFn: () => withAuthRetry(() => listingBlueprintService.getEffective()),
    staleTime: 1 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

export function useUpsertBlueprint() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (payload: Partial<ListingBlueprint>) =>
      withAuthRetry(() => listingBlueprintService.upsert(payload)),
    onSuccess: (bp) => {
      qc.setQueryData<ListingBlueprint>(keys.root, bp);
      qc.invalidateQueries({ queryKey: keys.effective });
    },
  });
}

export function useResetBlueprint() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: () => withAuthRetry(() => listingBlueprintService.reset()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.root });
      qc.invalidateQueries({ queryKey: keys.effective });
    },
  });
}

export function usePatchHiddenFields() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (body: PatchHiddenBody) =>
      withAuthRetry(() => listingBlueprintService.patchHidden(body)),
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: keys.root });
      const prev = qc.getQueryData<ListingBlueprint>(keys.root);

      if (prev) {
        let nextHidden = new Set(prev.hiddenFields);
        if ("set" in body) {
          nextHidden = new Set(body.set || []);
        } else {
          (body.add || []).forEach((f) => nextHidden.add(f));
          (body.remove || []).forEach((f) => nextHidden.delete(f));
        }
        const optimistic = { ...prev, hiddenFields: Array.from(nextHidden) };
        qc.setQueryData<ListingBlueprint>(keys.root, optimistic);
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.root, ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.root });
      qc.invalidateQueries({ queryKey: keys.effective });
    },
  });
}

export function useCreateCustomField() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (field: DefaultCustomField) =>
      withAuthRetry(() => listingBlueprintService.createCustomField(field)),
    onMutate: async (field) => {
      await qc.cancelQueries({ queryKey: keys.root });
      const prev = qc.getQueryData<ListingBlueprint>(keys.root);

      if (prev) {
        const arr = [...(prev.defaultCustomFields || [])];
        const idx = arr.findIndex((f) => f.key === field.key);
        if (idx >= 0) arr[idx] = { ...arr[idx], ...field };
        else arr.unshift(field);
        qc.setQueryData<ListingBlueprint>(keys.root, {
          ...prev,
          defaultCustomFields: arr,
        });
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.root, ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.root });
      qc.invalidateQueries({ queryKey: keys.effective });
    },
  });
}

export function useUpdateCustomField() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (args: {
      key: string;
      patch: Partial<DefaultCustomField> & { key?: never };
    }) =>
      withAuthRetry(() =>
        listingBlueprintService.updateCustomField(args.key, args.patch)
      ),
    onMutate: async ({ key, patch }) => {
      await qc.cancelQueries({ queryKey: keys.root });
      const prev = qc.getQueryData<ListingBlueprint>(keys.root);

      if (prev) {
        const arr = [...(prev.defaultCustomFields || [])];
        const idx = arr.findIndex((f) => f.key === key);
        if (idx >= 0) arr[idx] = { ...arr[idx], ...patch, key };
        qc.setQueryData<ListingBlueprint>(keys.root, {
          ...prev,
          defaultCustomFields: arr,
        });
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.root, ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.root });
      qc.invalidateQueries({ queryKey: keys.effective });
    },
  });
}

export function useDeleteCustomField() {
  const qc = useQueryClient();
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (key: string) =>
      withAuthRetry(() => listingBlueprintService.deleteCustomField(key)),
    onMutate: async (key) => {
      await qc.cancelQueries({ queryKey: keys.root });
      const prev = qc.getQueryData<ListingBlueprint>(keys.root);

      if (prev) {
        const next = (prev.defaultCustomFields || []).filter(
          (f) => f.key !== key
        );
        qc.setQueryData<ListingBlueprint>(keys.root, {
          ...prev,
          defaultCustomFields: next,
        });
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.root, ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.root });
      qc.invalidateQueries({ queryKey: keys.effective });
    },
  });
}

/** Upload a product image to Supabase Storage; resolves to { url, key }. */
export function useUploadListingImage() {
  const withAuthRetry = useWithAuthRetry();

  return useMutation({
    mutationFn: (file: File) =>
      withAuthRetry(() => listingBlueprintService.uploadImage(file)),
  });
}
