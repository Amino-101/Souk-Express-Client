import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import categoriesService, {
  type Category,
  ApiError,
} from "../services/Categories/categoriesService";
import { useAuth } from "../hooks/useAuth";

const key = ["categories"];

export function useCategoriesList() {
  const { refreshAccessToken } = useAuth();

  const withAuthRetry = async <T>(op: () => Promise<T>): Promise<T> => {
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

  return useQuery({
    queryKey: key,
    queryFn: () => withAuthRetry(() => categoriesService.list()),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  const { refreshAccessToken } = useAuth();

  const withAuthRetry = async <T>(op: () => Promise<T>): Promise<T> => {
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

  return useMutation({
    mutationFn: (name: string) =>
      withAuthRetry(() => categoriesService.create(name)),
    onMutate: async (name) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<Category[]>(key) || [];
      const optimistic: Category = { id: `tmp-${Date.now()}`, name };
      qc.setQueryData<Category[]>(key, [optimistic, ...prev]);
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
    },
    onSuccess: (created) => {
      qc.setQueryData<Category[]>(key, (curr) =>
        (curr || []).map((c) =>
          c.id.startsWith("tmp-") && c.name === created.name ? created : c
        )
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });
}

export function useRenameCategory() {
  const qc = useQueryClient();
  const { refreshAccessToken } = useAuth();

  const withAuthRetry = async <T>(op: () => Promise<T>): Promise<T> => {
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

  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) =>
      withAuthRetry(() => categoriesService.rename(id, name)),
    onMutate: async ({ id, name }) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<Category[]>(key) || [];
      qc.setQueryData<Category[]>(
        key,
        prev.map((c) => (c.id === id ? { ...c, name } : c))
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  const { refreshAccessToken } = useAuth();

  const withAuthRetry = async <T>(op: () => Promise<T>): Promise<T> => {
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

  return useMutation({
    mutationFn: (id: string) =>
      withAuthRetry(() => categoriesService.remove(id)),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<Category[]>(key) || [];
      qc.setQueryData<Category[]>(
        key,
        prev.filter((c) => c.id !== id)
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });
}
