import type { UserData } from "@/types/api";

export function mockFetchResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    text: async () => JSON.stringify(body),
    json: async () => body,
  } as unknown as Response;
}

export function mockBinaryResponse(blob: Blob, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    blob: async () => blob,
    text: async () => "",
    json: async () => {
      throw new Error("Binary responses do not contain JSON");
    },
  } as unknown as Response;
}

export function installFetchMock(
  handler: (url: string, init: RequestInit) => Response | Promise<Response>,
) {
  const mock = vi.fn((input: RequestInfo | URL, init: RequestInit = {}) =>
    handler(String(input), init),
  );
  vi.stubGlobal("fetch", mock);
  return mock;
}

export function errorBody(
  code: string,
  message: string,
  status: number,
): Response {
  return mockFetchResponse({ error: { code, message, details: [] } }, status);
}

export const customerUser: UserData = {
  id: "11111111-1111-4111-8111-111111111111",
  first_name: "Ada",
  last_name: "Lovelace",
  email: "ada@example.com",
  role: "CUSTOMER",
};

export const agentUser: UserData = {
  id: "22222222-2222-4222-8222-222222222222",
  first_name: "Grace",
  last_name: "Hopper",
  email: "grace@example.com",
  role: "AGENT",
};

export const adminUser: UserData = {
  id: "33333333-3333-4333-8333-333333333333",
  first_name: "Ada",
  last_name: "Administrator",
  email: "admin@example.com",
  role: "ADMIN",
};

export function installAuthenticatedFetchMock(
  handler: (url: string, init: RequestInit) => Response | Promise<Response>,
  user: UserData = customerUser,
) {
  return installFetchMock((url, init) => {
    if (url.includes("/auth/refresh")) {
      return mockFetchResponse({
        data: {
          access_token: "test-access-token",
          token_type: "bearer",
          expires_in: 900,
          user,
        },
      });
    }
    return handler(url, init);
  });
}
