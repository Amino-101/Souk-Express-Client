import type { LoginRequest, SignupRequest, SignupResult } from "./AuthModels";

export interface AuthState {
  isAuthenticated: boolean;
  loading: boolean;
  user: { email: string; id: string } | null;
}

export interface AuthContextType extends AuthState {
  login: (data: LoginRequest) => Promise<void>;
  signUp: (data: SignupRequest) => Promise<SignupResult>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  /** Supabase refreshes tokens on its own; kept for the hooks' retry helper. */
  refreshAccessToken: () => Promise<void>;
}
