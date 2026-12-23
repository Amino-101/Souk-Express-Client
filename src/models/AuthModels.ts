export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignupRequest {
  email: string;
  password: string;
  /** Used to name the shop and its address (slug). */
  shopName?: string;
}

export interface SignupResult {
  /** False when Supabase asks the user to confirm their email first. */
  signedIn: boolean;
}
