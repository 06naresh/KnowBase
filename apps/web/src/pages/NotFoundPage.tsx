import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-coral">404</p>
      <h1 className="mt-3 text-3xl font-semibold text-foreground">
        We could not find that page
      </h1>
      <p className="mt-4 text-muted-foreground">
        The page may have moved, or the address may be incorrect.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">Return home</Link>
      </Button>
    </div>
  );
}
