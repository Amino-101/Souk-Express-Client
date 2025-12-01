import TokenStorage from "../Authentication/TokenStorage";

export type Category = { id: string; name: string };

type ApiResponse<T> = { success: boolean; message: string; data: T };
type ErrorPayload = { message?: string; success?: boolean };

function isErrorPayload(x: unknown): x is ErrorPayload {
  return typeof x === "object" && x !== null && "message" in x;
}
function isApiResponse<T>(x: unknown): x is ApiResponse<T> {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.success === "boolean" &&
    typeof o.message === "string" &&
    "data" in o
  );
}

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export class CategoriesService {
  private base: string;

  constructor(baseUrl: string) {
    this.base = baseUrl.replace(/\/$/, "");
  }

  private url(path: string) {
    return `${this.base}${path.startsWith("/") ? "" : "/"}${path}`;
  }

  private headers(): HeadersInit {
    const token = TokenStorage.getAccessToken();
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  private async parseJsonSafe(res: Response): Promise<unknown | undefined> {
    try {
      return await res.json();
    } catch {
      return undefined;
    }
  }

  private ensureToken() {
    const token = TokenStorage.getAccessToken();
    if (!token) {
      const msg = "No access token: user is not authenticated";
      console.error(`[categoriesService] ${msg}`);
      throw new ApiError(msg, 401);
    }
  }

  private async request<T>(
    path: string,
    init?: Omit<RequestInit, "headers"> & { signal?: AbortSignal }
  ): Promise<T> {
    this.ensureToken();

    const res = await fetch(this.url(path), {
      method: "GET",
      headers: this.headers(),
      ...init,
    });

    if (!res.ok) {
      const payload = await this.parseJsonSafe(res);
      const msg =
        (isErrorPayload(payload) && payload.message) ||
        `Request failed (${res.status} ${res.statusText})`;
      console.error(`[categoriesService] ${msg}`);
      throw new ApiError(msg, res.status);
    }

    const payload = await this.parseJsonSafe(res);
    if (!isApiResponse<T>(payload)) {
      throw new ApiError("Malformed server response");
    }

    if (!payload.success) {
      throw new ApiError(payload.message || "Unknown error");
    }

    return payload.data;
  }

  list(signal?: AbortSignal) {
    return this.request<Category[]>("/", { signal });
  }

  create(name: string, signal?: AbortSignal) {
    return this.request<Category>("/", {
      method: "POST",
      body: JSON.stringify({ name }),
      signal,
    });
  }

  rename(id: string, name: string, signal?: AbortSignal) {
    return this.request<Category>(`/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ name }),
      signal,
    });
  }

  remove(id: string, signal?: AbortSignal) {
    return this.request<Category>(`/${encodeURIComponent(id)}`, {
      method: "DELETE",
      signal,
    });
  }
}

// Singleton
const categoriesService = new CategoriesService(
  "http://localhost:3000/categories"
);
export default categoriesService;
