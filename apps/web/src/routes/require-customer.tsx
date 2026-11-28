import { Navigate, Outlet, useLocation } from "react-router-dom";

import { LoadingState } from "@/components/feedback/loading-state";
import { useAuth } from "@/features/auth/auth-provider";

export function RequireCustomer() {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return <LoadingState label="Checking your session" />;
  }

  if (status === "unauthenticated" || !user) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }

  if (user.role !== "CUSTOMER") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
