export class ApiError extends Error {
  status?: number;
  code?: string;
  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type PgLikeError = {
  message: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
};

const FRIENDLY: Record<string, { message?: string; status: number }> = {
  "23505": { message: "This already exists.", status: 409 },
  "23503": { message: "This item is still used elsewhere.", status: 409 },
  "23514": { message: "Some values are not valid.", status: 400 },
  "42501": { status: 403 },
  PGRST116: { message: "Not found.", status: 404 },
  PGRST301: { message: "Your session expired, please sign in again.", status: 401 },
};

/** Turn a Supabase / PostgREST error into an ApiError with a readable message. */
export function toApiError(err: PgLikeError | null | undefined): ApiError {
  if (!err) return new ApiError("Unknown error");
  const known = err.code ? FRIENDLY[err.code] : undefined;
  const message =
    known?.message ??
    // messages raised by our SQL functions are already user friendly
    err.message ??
    "Something went wrong";
  return new ApiError(message, known?.status ?? 400, err.code);
}

/** Return data or throw a readable ApiError. */
export function unwrap<T = unknown>(res: { data: unknown; error: PgLikeError | null }): T {
  if (res.error) throw toApiError(res.error);
  return res.data as T;
}

export function errorMessage(e: unknown, fallback = "Something went wrong"): string {
  if (e instanceof Error && e.message) return e.message;
  return fallback;
}
