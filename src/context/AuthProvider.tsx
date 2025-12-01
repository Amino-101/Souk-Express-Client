import React, { useState, useEffect, type ReactNode } from "react";
import AuthService from "../services/Authentication/authService";
import tokenStorage from "../services/Authentication/TokenStorage";
import type { AuthState } from "../models/AuthContextModels";
import { jwtDecode } from "jwt-decode";
import { AuthContext } from "./AuthContext";

interface JwtPayload {
  id: string;
  email: string;
  exp: number;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    loading: true,
    user: null,
  });

  useEffect(() => {
    const token = tokenStorage.getAccessToken();
    if (token) {
      try {
        const decoded = jwtDecode<JwtPayload>(token);
        if (decoded.exp * 1000 > Date.now()) {
          setState({
            isAuthenticated: true,
            loading: false,
            user: { email: decoded.email, id: decoded.id },
          });
        } else {
          tokenStorage.clearTokens();
          setState((prev) => ({ ...prev, loading: false }));
        }
      } catch {
        tokenStorage.clearTokens();
        setState((prev) => ({ ...prev, loading: false }));
      }
    } else {
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  const login = async (data: { email: string; password: string }) => {
    const res = await AuthService.login(data);
    tokenStorage.setTokens(res.accessToken, res.refreshToken);

    const decoded = jwtDecode<JwtPayload>(res.accessToken);
    setState({
      isAuthenticated: true,
      loading: false,
      user: { email: decoded.email, id: decoded.id },
    });
  };

  const signUp = async (data: { email: string; password: string }) => {
    await AuthService.signUp(data);
    await login(data);
  };

  const refreshAccessToken = async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    if (!refreshToken) throw new Error("No refresh token available");
    const res = await AuthService.refreshToken({ refreshToken });
    tokenStorage.setTokens(res.accessToken, refreshToken);

    const decoded = jwtDecode<JwtPayload>(res.accessToken);
    setState((prev) => ({
      ...prev,
      user: { email: decoded.email, id: decoded.id },
    }));
  };

  const logout = async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    if (refreshToken) {
      await AuthService.logout({ refreshToken });
    }
    tokenStorage.clearTokens();
    setState({ isAuthenticated: false, loading: false, user: null });
  };

  return (
    <AuthContext.Provider
      value={{ ...state, login, signUp, logout, refreshAccessToken }}
    >
      {children}
    </AuthContext.Provider>
  );
};
