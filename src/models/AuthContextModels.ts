import type { LoginRequest, SignupRequest } from "./AuthModels";

export interface AuthState {
  isAuthenticated: boolean;
  loading: boolean;
  user: { email: string; id: string } | null;
}

export interface AuthContextType extends AuthState {
  login: (data: LoginRequest) => Promise<void>;
  signUp: (data: SignupRequest) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<void>;
}
