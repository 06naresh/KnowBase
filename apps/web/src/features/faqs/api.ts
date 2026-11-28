import { apiClient } from "@/services/api-client";
import type { FaqCategoryListResponse, FaqListResponse } from "@/types/api";

export interface FaqQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  categoryId?: string;
}

function buildFaqQuery(query: FaqQuery): string {
  const params = new URLSearchParams();
  params.set("page", String(query.page ?? 1));
  params.set("page_size", String(query.pageSize ?? 20));

  if (query.search) {
    params.set("search", query.search);
  }
  if (query.categoryId) {
    params.set("category_id", query.categoryId);
  }

  return `?${params.toString()}`;
}

export const faqApi = {
  listFaqs(query: FaqQuery = {}): Promise<FaqListResponse> {
    return apiClient.request<FaqListResponse>(`/faqs${buildFaqQuery(query)}`);
  },

  listCategories(): Promise<FaqCategoryListResponse> {
    return apiClient.request<FaqCategoryListResponse>("/faqs/categories");
  },
};
