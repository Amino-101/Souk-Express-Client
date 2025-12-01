import type { JSX } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

interface Props {
  children: JSX.Element;
}

const PublicRoute = ({ children }: Props) => {
  const auth = useAuth();

  if (auth.loading) {
    return <div>Loading...</div>;
  }

  // If user is logged in, redirect to dashboard or home page
  if (auth.isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default PublicRoute;
