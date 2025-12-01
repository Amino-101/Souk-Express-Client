import TokenStorage from "../Authentication/TokenStorage";
import type {
  ApiResponse,
  User,
  WorkingHours,
  WorkingDays,
  MailingInfo,
  NameUpdate,
  CurrencyUpdate,
  LanguageUpdate,
  HoursUpdate,
  Is247Update,
  WorkingDaysUpdate,
  LocationUpdate,
  OnlineUpdate,
} from "../../models/GeneralSettingsModels";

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

export class GeneralSettingsService {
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
      console.error(`[generalSettingsService] ${msg}`);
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
      console.error(`[generalSettingsService] ${msg}`);
      throw new ApiError(msg, res.status);
    }

    const payload = await this.parseJsonSafe(res);
    if (!isApiResponse<T>(payload)) {
      throw new ApiError("Malformed server response");
    }

    if (payload.message) {
      console.info(`[generalSettingsService] ${payload.message}`);
    }

    if (!payload.success) {
      throw new ApiError(payload.message || "Unknown error");
    }

    return payload.data;
  }

  // -------- Endpoints --------

  getMe(signal?: AbortSignal) {
    return this.request<User>("/me", { signal });
  }

  getMarketplaceName(signal?: AbortSignal) {
    return this.request<string>("/marketplace-name", { signal });
  }
  updateMarketplaceName(marketplaceName: string, signal?: AbortSignal) {
    return this.request<NameUpdate>("/marketplace-name", {
      method: "PATCH",
      body: JSON.stringify({ marketplaceName }),
      signal,
    });
  }

  getMarketplaceCurrency(signal?: AbortSignal) {
    return this.request<string>("/marketplace-currency", { signal });
  }
  updateMarketplaceCurrency(marketplaceCurrency: string, signal?: AbortSignal) {
    return this.request<CurrencyUpdate>("/marketplace-currency", {
      method: "PATCH",
      body: JSON.stringify({ marketplaceCurrency }),
      signal,
    });
  }

  getMarketplaceLanguage(signal?: AbortSignal) {
    return this.request<User["marketplaceLanguage"]>("/marketplace-language", {
      signal,
    });
  }
  updateMarketplaceLanguage(
    marketplaceLanguage: User["marketplaceLanguage"],
    signal?: AbortSignal
  ) {
    return this.request<LanguageUpdate>("/marketplace-language", {
      method: "PATCH",
      body: JSON.stringify({ marketplaceLanguage }),
      signal,
    });
  }

  getWorkingHours(signal?: AbortSignal) {
    return this.request<WorkingHours>("/working-hours", { signal });
  }
  updateWorkingHours(hours: WorkingHours, signal?: AbortSignal) {
    return this.request<HoursUpdate>("/working-hours", {
      method: "PATCH",
      body: JSON.stringify(hours),
      signal,
    });
  }

  getIs24_7(signal?: AbortSignal) {
    return this.request<boolean>("/is-24-7", { signal });
  }
  updateIs24_7(marketplaceWorks24_7: boolean, signal?: AbortSignal) {
    return this.request<Is247Update>("/is-24-7", {
      method: "PATCH",
      body: JSON.stringify({ marketplaceWorks24_7 }),
      signal,
    });
  }

  getWorkingDays(signal?: AbortSignal) {
    return this.request<WorkingDays>("/working-days", { signal });
  }
  updateWorkingDays(days: WorkingDays, signal?: AbortSignal) {
    return this.request<WorkingDaysUpdate>("/working-days", {
      method: "PATCH",
      body: JSON.stringify(days),
      signal,
    });
  }

  getLocation(signal?: AbortSignal) {
    return this.request<string>("/location", { signal });
  }
  updateLocation(location: string, signal?: AbortSignal) {
    return this.request<LocationUpdate>("/location", {
      method: "PATCH",
      body: JSON.stringify({ location }),
      signal,
    });
  }

  getIsOnline(signal?: AbortSignal) {
    return this.request<boolean>("/is-online", { signal });
  }
  updateIsOnline(online: boolean, signal?: AbortSignal) {
    return this.request<OnlineUpdate>("/is-online", {
      method: "PATCH",
      body: JSON.stringify({ online }),
      signal,
    });
  }

  getMailingInfo(signal?: AbortSignal) {
    return this.request<MailingInfo>("/mailing-info", { signal });
  }
  updateMailingInfo(info: MailingInfo, signal?: AbortSignal) {
    return this.request<MailingInfo>("/mailing-info", {
      method: "PATCH",
      body: JSON.stringify(info),
      signal,
    });
  }
}

// Singleton
const generalSettingsService = new GeneralSettingsService(
  "http://localhost:3000/general-settings"
);
export default generalSettingsService;
