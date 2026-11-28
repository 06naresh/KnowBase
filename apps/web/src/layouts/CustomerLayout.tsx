import { LifeBuoy, LogOut, PlusCircle } from "lucide-react";
import { useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";

import { ThemeToggle } from "@/components/common/theme-toggle";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";
import { NotificationBell } from "@/features/notifications/notification-bell";

const navigation = [
  { to: "/customer/dashboard", label: "Dashboard" },
  { to: "/customer/tickets", label: "My tickets" },
  { to: "/customer/notifications", label: "Notifications" },
  { to: "/customer/profile", label: "Profile" },
];

export function CustomerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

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
            to="/customer/dashboard"
            className="flex items-center gap-2 rounded-md text-lg font-semibold tracking-tight text-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blush"
          >
            <LifeBuoy className="h-6 w-6" aria-hidden="true" />
            KnowBase
          </Link>

          <nav
            aria-label="Customer navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link to="/customer/tickets/new">
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                New ticket
              </Link>
            </Button>
            <NotificationBell
              role="customer"
              to="/customer/notifications"
              label="Customer notifications"
            />
            <ThemeToggle />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">
                {signingOut ? "Signing out" : "Sign out"}
              </span>
            </Button>
            <details className="relative md:hidden">
              <summary className="cursor-pointer list-none rounded-md border border-border px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Menu
              </summary>
              <nav
                aria-label="Mobile customer navigation"
                className="absolute right-0 z-10 mt-2 w-48 rounded-lg border border-border bg-card p-2 shadow-lg"
              >
                {navigation.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="block rounded-md px-3 py-2 text-sm hover:bg-secondary"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  to="/customer/tickets/new"
                  className="block rounded-md px-3 py-2 text-sm hover:bg-secondary"
                >
                  New ticket
                </Link>
              </nav>
            </details>
          </div>
        </div>
        {user ? (
          <p className="sr-only">Signed in as {user.email}</p>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-card/60 px-6 py-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>KnowBase customer support</p>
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
