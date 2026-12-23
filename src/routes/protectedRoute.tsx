// src/routes/ProtectedRoute.tsx
import type { JSX } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

interface Props {
  children: JSX.Element;
}

const ProtectedRoute = ({ children }: Props) => {
  const auth = useAuth();

  if (auth.loading) {
    // You can show a loader or blank screen while auth state initializes
    return <div className="flex min-h-screen items-center justify-center text-gray-400">…</div>;
  }

  if (!auth.isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
