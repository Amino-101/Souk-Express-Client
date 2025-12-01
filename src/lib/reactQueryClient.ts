import { QueryClient, type QueryClientConfig } from "@tanstack/react-query";

type HttpStatusish = { status?: number };
function isAuthError(e: unknown): e is HttpStatusish {
  return (
    typeof e === "object" &&
    e !== null &&
    "status" in e &&
    typeof (e as { status?: unknown }).status === "number" &&
    (((e as { status?: number }).status ?? 0) === 401 ||
      ((e as { status?: number }).status ?? 0) === 403)
  );
}

const config: QueryClientConfig = {
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry(failureCount: number, error: unknown) {
        if (isAuthError(error)) return false;
        return failureCount < 2;
      },
    },
    mutations: {
      retry: false,
    },
  },
};

export const queryClient = new QueryClient(config);
