import { Card } from "@/components/ui/card";

export function AdminSettingsPage() {
  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral">
          Administration
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Settings
        </h1>
        <p className="mt-3 text-muted-foreground">
          This screen reports configuration boundaries only.
        </p>
      </header>

      <Card className="space-y-4 p-6">
        <h2 className="text-xl font-semibold tracking-tight">
          Environment-managed configuration
        </h2>
        <p className="text-sm text-muted-foreground">
          Infrastructure configuration is managed by deployment administrators
          outside this portal. No editable settings are exposed here.
        </p>
        <p className="text-sm text-muted-foreground">
          This screen intentionally contains no configuration fields, stored values,
          or administrative controls.
        </p>
      </Card>
    </div>
  );
}
