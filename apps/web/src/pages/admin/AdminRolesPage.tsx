import { Link } from "react-router-dom";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const roles = [
  {
    role: "CUSTOMER",
    responsibility:
      "Create and track support tickets, reply to conversations, upload permitted attachments, and view public help content.",
  },
  {
    role: "AGENT",
    responsibility:
      "Work assigned ticket queues, respond to customers, add internal notes, and update ticket status and priority as permitted.",
  },
  {
    role: "ADMIN",
    responsibility:
      "Manage accounts and roles, view all tickets, manage ticket categories and help content, and review audit logs.",
  },
] as const;

export function AdminRolesPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Roles and permissions
        </h1>
        <p className="mt-3 text-muted-foreground">
          KnowBase supports three approved roles. These are high-level responsibilities;
          the backend enforces the exact permissions for every operation.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Approved roles</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-4">
            {roles.map(({ role, responsibility }) => (
              <li
                key={role}
                className="rounded-lg border border-border bg-background/50 p-4"
              >
                <p className="font-semibold">{role}</p>
                <p className="mt-1 text-sm text-muted-foreground">{responsibility}</p>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-semibold tracking-tight">Change a user's role</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Role assignments are changed in User Management. Open an account, review the
          current and proposed roles, and confirm the change. The backend validates the
          request, including last-active-administrator protection.
        </p>
        <Link
          to="/admin/users"
          className="mt-4 inline-flex rounded-md text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Go to User Management →
        </Link>
      </Card>
    </div>
  );
}
