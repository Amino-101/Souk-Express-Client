import TokenStorage from "../Authentication/TokenStorage";
import type {
  ListingBlueprint,
  EffectiveFieldsPayload,
  PatchHiddenBody,
  DefaultCustomField,
  ImagePresign,
} from "../../models/BlueprintModels";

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

export class ListingBlueprintService {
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
      console.error(`[listingBlueprintService] ${msg}`);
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
      console.error(`[listingBlueprintService] ${msg}`);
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

  /** ---- Endpoints ---- */

  /** GET /listings/blueprint */
  get(signal?: AbortSignal) {
    return this.request<ListingBlueprint>("/blueprint", { signal });
  }

  /** PUT /listings/blueprint */
  upsert(
    payload: Partial<
      Pick<
        ListingBlueprint,
        | "hiddenFields"
        | "defaultAvailability"
        | "allowDiscounts"
        | "defaultCustomFields"
        | "fieldOrder"
      >
    >,
    signal?: AbortSignal
  ) {
    return this.request<ListingBlueprint>("/blueprint", {
      method: "PUT",
      body: JSON.stringify(payload ?? {}),
      signal,
    });
  }

  /** DELETE /listings/blueprint  (resets to empty/default blueprint) */
  reset(signal?: AbortSignal) {
    return this.request<{ reset: true }>("/blueprint", {
      method: "DELETE",
      signal,
    });
  }

  /** GET /listings/blueprint/effective (for building dynamic form) */
  getEffective(signal?: AbortSignal) {
    return this.request<EffectiveFieldsPayload>("/blueprint/effective", {
      signal,
    });
  }

  /** PATCH /listings/blueprint/hidden */
  patchHidden(body: PatchHiddenBody, signal?: AbortSignal) {
    return this.request<ListingBlueprint>("/blueprint/hidden", {
      method: "PATCH",
      body: JSON.stringify(body),
      signal,
    });
  }

  /** POST /listings/blueprint/custom-fields (create or upsert by key) */
  createCustomField(field: DefaultCustomField, signal?: AbortSignal) {
    return this.request<ListingBlueprint>("/blueprint/custom-fields", {
      method: "POST",
      body: JSON.stringify(field),
      signal,
    });
  }

  /** PATCH /listings/blueprint/custom-fields/:key */
  updateCustomField(
    key: string,
    patch: Partial<DefaultCustomField> & { key?: never },
    signal?: AbortSignal
  ) {
    return this.request<ListingBlueprint>(
      `/blueprint/custom-fields/${encodeURIComponent(key)}`,
      {
        method: "PATCH",
        body: JSON.stringify(patch ?? {}),
        signal,
      }
    );
  }

  /** DELETE /listings/blueprint/custom-fields/:key */
  deleteCustomField(key: string, signal?: AbortSignal) {
    return this.request<ListingBlueprint>(
      `/blueprint/custom-fields/${encodeURIComponent(key)}`,
      {
        method: "DELETE",
        signal,
      }
    );
  }

  /** POST /listings/images/presign  (S3 presigned POST for direct upload) */
  createImagePresign(
    params: { contentType: string; filename?: string },
    signal?: AbortSignal
  ) {
    return this.request<ImagePresign>("/images/presign", {
      method: "POST",
      body: JSON.stringify(params),
      signal,
    });
  }
}

/** Singleton */
const listingBlueprintService = new ListingBlueprintService(
  "http://localhost:3000/listings"
);
export default listingBlueprintService;
