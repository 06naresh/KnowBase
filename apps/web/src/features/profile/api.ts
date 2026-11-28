import { apiClient } from "@/services/api-client";
import type {
  UpdateProfileInput,
  UserDetailResponse,
} from "@/types/api";

export const profileApi = {
  getMe(): Promise<UserDetailResponse> {
    return apiClient.request<UserDetailResponse>("/users/me", {}, {
      authenticated: true,
    });
  },

  updateMe(input: UpdateProfileInput): Promise<UserDetailResponse> {
    return apiClient.request<UserDetailResponse>(
      "/users/me",
      { method: "PATCH", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },
};
