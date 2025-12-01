import axios, { type AxiosInstance } from "axios";
import type {
  LoginRequest,
  SignupRequest,
  LoginResponse,
  TokenRefreshRequest,
  TokenRefreshResponse,
  LogoutRequest,
  ApiMessage,
} from "../../models/AuthModels";

class AuthService {
  private api: AxiosInstance;

  constructor(baseURL: string) {
    this.api = axios.create({
      baseURL,
      headers: {
        "Content-Type": "application/json",
      },
    });
  }

  /**
   * Register a new user
   */
  async signUp(data: SignupRequest): Promise<ApiMessage> {
    const res = await this.api.post<ApiMessage>("/auth/signup", data);
    return res.data;
  }

  /**
   * Login and retrieve tokens
   */
  async login(data: LoginRequest): Promise<LoginResponse> {
    const res = await this.api.post<LoginResponse>("/auth/login", data);
    return res.data;
  }

  /**
   * Refresh the access token using a refresh token
   */
  async refreshToken(data: TokenRefreshRequest): Promise<TokenRefreshResponse> {
    const res = await this.api.post<TokenRefreshResponse>("/auth/token", data);
    return res.data;
  }

  /**
   * Logout and invalidate the refresh token
   */
  async logout(data: LogoutRequest): Promise<ApiMessage> {
    // Axios delete with body requires `data` key inside config
    const res = await this.api.delete<ApiMessage>("/auth/logout", { data });
    return res.data;
  }
}

export default new AuthService("http://localhost:3000");
