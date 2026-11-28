import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";

import { ThemeProvider } from "@/app/theme-provider";
import { AuthProvider } from "@/features/auth/auth-provider";

function createClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
}

export function renderWithRouter(ui: ReactElement, route = "/") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <QueryClientProvider client={createClient()}>
        <ThemeProvider>{ui}</ThemeProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

export function renderWithAuth(ui: ReactElement, route = "/login") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <QueryClientProvider client={createClient()}>
        <ThemeProvider>
          <AuthProvider>{ui}</AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
}
