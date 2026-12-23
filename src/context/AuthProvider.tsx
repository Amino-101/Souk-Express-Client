import React, { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { ApiError } from "../lib/errors";
import { queryClient } from "../lib/reactQueryClient";
import type { AuthContextType, AuthState } from "../models/AuthContextModels";
import type { LoginRequest, SignupRequest } from "../models/AuthModels";
import { AuthContext } from "./AuthContext";

function stateFrom(session: Session | null): AuthState {
  const u = session?.user;
  return {
    isAuthenticated: Boolean(u),
    loading: false,
    user: u ? { id: u.id, email: u.email ?? "" } : null,
  };
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    loading: true,
    user: null,
  });

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setState(stateFrom(data.session));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setState(stateFrom(session));
      if (event === "SIGNED_OUT") queryClient.clear();
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(async ({ email, password }: LoginRequest) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new ApiError(error.message, error.status, error.code);
  }, []);

  const signUp = useCallback(async ({ email, password, shopName }: SignupRequest) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { shop_name: shopName?.trim() || undefined },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (error) throw new ApiError(error.message, error.status, error.code);
    return { signedIn: Boolean(data.session) };
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new ApiError(error.message, error.status, error.code);
  }, []);

  const refreshAccessToken = useCallback(async () => {
    const { error } = await supabase.auth.refreshSession();
    if (error) throw new ApiError(error.message, 401);
  }, []);

  const value: AuthContextType = useMemo(
    () => ({ ...state, login, signUp, logout, resetPassword, refreshAccessToken }),
    [state, login, signUp, logout, resetPassword, refreshAccessToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
