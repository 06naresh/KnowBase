import { apiClient } from "@/services/api-client";
import type {
  LoginResponse,
  MessageResponse,
  RegisterResponse,
} from "@/types/api";

export interface RegisterInput {
  first_name: string;
  last_name?: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  password: string;
}

export const authApi = {
  register(input: RegisterInput): Promise<RegisterResponse> {
    return apiClient.request<RegisterResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  login(input: LoginInput): Promise<LoginResponse> {
    return apiClient.request<LoginResponse>(
      "/auth/login",
      { method: "POST", body: JSON.stringify(input) },
      { withCredentials: true },
    );
  },

  refresh(): Promise<LoginResponse> {
    return apiClient.request<LoginResponse>(
      "/auth/refresh",
      { method: "POST" },
      { withCredentials: true, csrf: true },
    );
  },

  logout(): Promise<MessageResponse> {
    return apiClient.request<MessageResponse>(
      "/auth/logout",
      { method: "POST" },
      { authenticated: true, withCredentials: true, csrf: true },
    );
  },

  forgotPassword(input: ForgotPasswordInput): Promise<MessageResponse> {
    return apiClient.request<MessageResponse>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  resetPassword(input: ResetPasswordInput): Promise<MessageResponse> {
    return apiClient.request<MessageResponse>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};
