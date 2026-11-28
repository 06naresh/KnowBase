import { LifeBuoy, LogOut } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";

import { ThemeToggle } from "@/components/common/theme-toggle";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";
import { cn } from "@/lib/utils";

const navigation = [
  { to: "/admin/dashboard", label: "Dashboard" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/roles", label: "Roles" },
  { to: "/admin/tickets", label: "Tickets" },
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/knowledge", label: "Knowledge" },
  { to: "/admin/faqs", label: "FAQs" },
  { to: "/admin/audit-logs", label: "Audit logs" },
  { to: "/admin/settings", label: "Settings" },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await logout();
    setSigningOut(false);
    navigate("/");
  };

  const links = navigation.map((item) => (
    <NavLink
      key={item.to}
      to={item.to}
      className={({ isActive }) =>
        cn(
          "block rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isActive
            ? "bg-secondary text-foreground"
            : "text-muted-foreground hover:bg-secondary hover:text-foreground",
        )
      }
    >
      {item.label}
    </NavLink>
  ));

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link
            to="/admin/dashboard"
            className="flex items-center gap-2 rounded-md text-lg font-semibold tracking-tight text-burgundy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-blush"
          >
            <LifeBuoy className="h-6 w-6" aria-hidden="true" />
            KnowBase Admin
          </Link>
          <nav aria-label="Admin navigation" className="hidden flex-wrap items-center gap-1 lg:flex">
            {links}
          </nav>
          <div className="flex items-center gap-2">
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
            <details className="relative lg:hidden">
              <summary className="cursor-pointer list-none rounded-md border border-border px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Menu
              </summary>
              <nav
                aria-label="Mobile admin navigation"
                className="absolute right-0 z-10 mt-2 w-48 rounded-lg border border-border bg-card p-2 shadow-lg"
              >
                {links}
              </nav>
            </details>
          </div>
        </div>
        {user ? <p className="sr-only">Signed in as {user.email}</p> : null}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-card/60 px-6 py-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>KnowBase administration</p>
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
