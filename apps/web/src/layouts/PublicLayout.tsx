import { useState } from "react";
import { LifeBuoy, LogOut } from "lucide-react";
import { Link, Outlet, useNavigate } from "react-router-dom";

import { ThemeToggle } from "@/components/common/theme-toggle";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";

const navigation = [
  { to: "/knowledge", label: "Knowledge base" },
  { to: "/faqs", label: "FAQs" },
];

export function PublicLayout() {
  const { isAuthenticated, status, user, logout } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const customerLinks =
    isAuthenticated && user?.role === "CUSTOMER"
      ? [
          { to: "/customer/dashboard", label: "Dashboard" },
          { to: "/customer/tickets", label: "My tickets" },
        ]
      : [];
  const visibleNavigation = [...navigation, ...customerLinks];

  const handleSignOut = async () => {
    setSigningOut(true);
    await logout();
    setSigningOut(false);
    navigate("/");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-md text-lg font-semibold tracking-tight text-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blush"
          >
            <LifeBuoy className="h-6 w-6" aria-hidden="true" />
            KnowBase
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {visibleNavigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {item.label}
              </Link>
            ))}
            {isAuthenticated ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {signingOut ? "Signing out" : "Sign out"}
              </Button>
            ) : status === "loading" ? (
              <span className="px-3 text-sm text-muted-foreground">Account</span>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Sign in
                </Link>
                <Button asChild size="sm">
                  <Link to="/register">Create account</Link>
                </Button>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            {isAuthenticated ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleSignOut}
                disabled={signingOut}
                aria-label="Sign out"
              >
                <LogOut className="h-5 w-5" aria-hidden="true" />
              </Button>
            ) : null}
            <ThemeToggle />
            <details className="relative">
              <summary className="cursor-pointer list-none rounded-md border border-border px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Menu
              </summary>
              <nav
                aria-label="Mobile navigation"
                className="absolute right-0 z-10 mt-2 w-48 rounded-lg border border-border bg-card p-2 shadow-lg"
              >
                {visibleNavigation.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="block rounded-md px-3 py-2 text-sm hover:bg-secondary"
                  >
                    {item.label}
                  </Link>
                ))}
                {!isAuthenticated ? (
                  <>
                    <Link
                      to="/login"
                      className="block rounded-md px-3 py-2 text-sm hover:bg-secondary"
                    >
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      className="block rounded-md px-3 py-2 text-sm hover:bg-secondary"
                    >
                      Create account
                    </Link>
                  </>
                ) : null}
              </nav>
            </details>
          </div>

          <div className="hidden md:block">
            <ThemeToggle />
          </div>
        </div>
        {isAuthenticated && user ? (
          <p className="sr-only">Signed in as {user.email}</p>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-card/60 px-6 py-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>KnowBase support portal</p>
          <div className="flex gap-4">
            <Link to="/knowledge" className="hover:text-foreground">
              Knowledge base
            </Link>
            <Link to="/faqs" className="hover:text-foreground">
              FAQs
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
