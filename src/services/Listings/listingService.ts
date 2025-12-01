import TokenStorage from "../Authentication/TokenStorage";
import type {
  Availability,
  CreateListingPayload,
  ListQuery,
  ListResponse,
  Listing,
  UpdateListingPayload,
} from "../../models/ListingModels";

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

export class ListingsService {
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

  private ensureToken() {
    const token = TokenStorage.getAccessToken();
    if (!token) {
      const msg = "No access token: user is not authenticated";
      console.error(`[listingsService] ${msg}`);
      throw new ApiError(msg, 401);
    }
  }

  private async parseJsonSafe(res: Response): Promise<unknown | undefined> {
    try {
      return await res.json();
    } catch {
      return undefined;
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
      console.error(`[listingsService] ${msg}`);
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

  private toQuery(params?: ListQuery) {
    if (!params) return "";
    const q = new URLSearchParams();

    if (params.q) q.set("q", params.q);
    if (typeof params.page === "number") q.set("page", String(params.page));
    if (typeof params.limit === "number") q.set("limit", String(params.limit));
    if (typeof params.availability === "string")
      q.set("availability", params.availability);
    if (typeof params.visible === "boolean")
      q.set("visible", String(params.visible));

    if (Array.isArray(params.category)) {
      if (params.category.length > 0)
        q.set("category", params.category.join(","));
    } else if (typeof params.category === "string") {
      q.set("category", params.category);
    }

    const s = q.toString();
    return s ? `?${s}` : "";
  }

  // ---- Endpoints ----

  /** GET /listings */
  list(params?: ListQuery, signal?: AbortSignal) {
    return this.request<ListResponse>(`${this.toQuery(params) || ""}`, {
      signal,
    });
  }

  /** GET /listings/:id */
  getOne(id: string, signal?: AbortSignal) {
    return this.request<Listing>(`/${encodeURIComponent(id)}`, { signal });
  }

  /** POST /listings */
  create(payload: CreateListingPayload, signal?: AbortSignal) {
    return this.request<Listing>("/", {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
      signal,
    });
  }

  /** PATCH /listings/:id */
  patch(id: string, payload: UpdateListingPayload, signal?: AbortSignal) {
    return this.request<Listing>(`/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload ?? {}),
      signal,
    });
  }

  /** DELETE /listings/:id */
  remove(id: string, signal?: AbortSignal) {
    return this.request<Listing>(`/${encodeURIComponent(id)}`, {
      method: "DELETE",
      signal,
    });
  }

  /** POST /listings/bulk/delete */
  bulkDelete(ids: string[], signal?: AbortSignal) {
    return this.request<{ deleted: number }>("/bulk/delete", {
      method: "POST",
      body: JSON.stringify({ ids }),
      signal,
    });
  }

  /** POST /listings/bulk/visibility */
  bulkVisibility(ids: string[], visible: boolean, signal?: AbortSignal) {
    return this.request<{ updated: number }>("/bulk/visibility", {
      method: "POST",
      body: JSON.stringify({ ids, visible }),
      signal,
    });
  }

  /** POST /listings/bulk/availability */
  bulkAvailability(
    ids: string[],
    availability: Availability,
    signal?: AbortSignal
  ) {
    return this.request<{ updated: number }>("/bulk/availability", {
      method: "POST",
      body: JSON.stringify({ ids, availability }),
      signal,
    });
  }

  /** POST /listings/bulk/categories */
  bulkCategories(
    ids: string[],
    categories: string[],
    mode: "set" | "add" | "remove" = "set",
    signal?: AbortSignal
  ) {
    return this.request<{ updated: number }>("/bulk/categories", {
      method: "POST",
      body: JSON.stringify({ ids, categories, mode }),
      signal,
    });
  }
}

/** Singleton (same base as blueprint) */
const listingsService = new ListingsService("http://localhost:3000/listings");
export default listingsService;
