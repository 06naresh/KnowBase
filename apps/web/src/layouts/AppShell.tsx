import { LifeBuoy } from "lucide-react";

import { Button } from "@/components/ui/button";

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-6 py-4">
          <LifeBuoy className="h-6 w-6 text-burgundy dark:text-blush" aria-hidden="true" />
          <span className="text-lg font-semibold tracking-tight text-burgundy dark:text-blush">
            KnowBase
          </span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
        <section className="rounded-lg border border-border bg-card p-8 shadow-sm">
          <p className="text-sm font-medium uppercase tracking-wide text-coral">Support portal</p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground">
            Welcome to KnowBase
          </h1>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            The application shell is ready. Customer, agent, and admin workflows are
            added in later development phases.
          </p>
          <Button className="mt-6" type="button">
            Get started
          </Button>
        </section>
      </main>
      <footer className="border-t border-border px-6 py-4 text-center text-sm text-muted-foreground">
        KnowBase support portal
      </footer>
    </div>
  );
}
