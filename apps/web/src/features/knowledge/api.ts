import { apiClient } from "@/services/api-client";
import type {
  ArticleListResponse,
  ArticleResponse,
  KnowledgeCategoryListResponse,
} from "@/types/api";

export interface ArticleQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  categoryId?: string;
  tag?: string;
  featured?: boolean;
}

function buildArticleQuery(query: ArticleQuery): string {
  const params = new URLSearchParams();
  params.set("page", String(query.page ?? 1));
  params.set("page_size", String(query.pageSize ?? 12));

  if (query.search) {
    params.set("search", query.search);
  }
  if (query.categoryId) {
    params.set("category_id", query.categoryId);
  }
  if (query.tag) {
    params.set("tag", query.tag);
  }
  if (query.featured !== undefined) {
    params.set("featured", String(query.featured));
  }

  return `?${params.toString()}`;
}

export const knowledgeApi = {
  listArticles(query: ArticleQuery = {}): Promise<ArticleListResponse> {
    return apiClient.request<ArticleListResponse>(
      `/knowledge/articles${buildArticleQuery(query)}`,
    );
  },

  getArticle(slug: string): Promise<ArticleResponse> {
    return apiClient.request<ArticleResponse>(
      `/knowledge/articles/${encodeURIComponent(slug)}`,
    );
  },

  listCategories(): Promise<KnowledgeCategoryListResponse> {
    return apiClient.request<KnowledgeCategoryListResponse>(
      "/knowledge/categories",
    );
  },
};
