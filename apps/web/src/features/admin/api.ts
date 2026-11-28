import { apiClient } from "@/services/api-client";
import type {
  AdminCreateUserInput,
  AdminMetricsResponse,
  AdminStatisticsResponse,
  AdminUpdateUserInput,
  AgentReportResponse,
  ArticleListResponse,
  ArticleResponse,
  AuditLogListResponse,
  AuditLogResponse,
  CategoryReportResponse,
  CreateArticleInput,
  CreateFaqInput,
  FaqCategoryInput,
  FaqCategoryListResponse,
  FaqCategoryResponse,
  FaqListResponse,
  FaqResponse,
  KnowledgeCategoryInput,
  KnowledgeCategoryListResponse,
  KnowledgeCategoryResponse,
  MessageResponse,
  RoleUpdateResponse,
  StatusUpdateResponse,
  TagListResponse,
  TagResponse,
  TicketCategoryDetailResponse,
  TicketCategoryInput,
  TicketSummaryResponse,
  UserCreatedResponse,
  UserDetailResponse,
  UserListResponse,
  UserRole,
  UserSummaryResponse,
  UpdateArticleInput,
  UpdateFaqInput,
} from "@/types/api";

export interface AdminUserQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: UserRole | "";
  isActive?: boolean | "";
}

export interface AuditLogQuery {
  page?: number;
  pageSize?: number;
  actorId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  createdFrom?: string;
  createdTo?: string;
}

function buildQuery(entries: Array<[string, string | number | boolean | undefined | null]>) {
  const params = new URLSearchParams();
  for (const [key, value] of entries) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }
  const suffix = params.toString();
  return suffix ? `?${suffix}` : "";
}

export const adminApi = {
  dashboard(): Promise<AdminMetricsResponse> {
    return apiClient.request<AdminMetricsResponse>("/admin/dashboard", {}, {
      authenticated: true,
    });
  },

  statistics(): Promise<AdminStatisticsResponse> {
    return apiClient.request<AdminStatisticsResponse>("/admin/statistics", {}, {
      authenticated: true,
    });
  },

  userSummary(): Promise<UserSummaryResponse> {
    return apiClient.request<UserSummaryResponse>("/admin/users/summary", {}, {
      authenticated: true,
    });
  },

  ticketSummary(): Promise<TicketSummaryResponse> {
    return apiClient.request<TicketSummaryResponse>("/admin/tickets/summary", {}, {
      authenticated: true,
    });
  },

  ticketReport(): Promise<AdminMetricsResponse> {
    return apiClient.request<AdminMetricsResponse>("/reports/tickets", {}, {
      authenticated: true,
    });
  },

  agentReport(): Promise<AgentReportResponse> {
    return apiClient.request<AgentReportResponse>("/reports/agents", {}, {
      authenticated: true,
    });
  },

  categoryReport(): Promise<CategoryReportResponse> {
    return apiClient.request<CategoryReportResponse>("/reports/categories", {}, {
      authenticated: true,
    });
  },

  listUsers(query: AdminUserQuery = {}): Promise<UserListResponse> {
    const suffix = buildQuery([
      ["page", query.page ?? 1],
      ["page_size", query.pageSize ?? 10],
      ["search", query.search],
      ["role", query.role],
      ["is_active", typeof query.isActive === "boolean" ? query.isActive : undefined],
    ]);
    return apiClient.request<UserListResponse>(`/users${suffix}`, {}, {
      authenticated: true,
    });
  },

  getUser(userId: string): Promise<UserDetailResponse> {
    return apiClient.request<UserDetailResponse>(`/users/${userId}`, {}, {
      authenticated: true,
    });
  },

  createUser(input: AdminCreateUserInput): Promise<UserCreatedResponse> {
    return apiClient.request<UserCreatedResponse>(
      "/admin/users",
      { method: "POST", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  updateUser(userId: string, input: AdminUpdateUserInput): Promise<UserDetailResponse> {
    return apiClient.request<UserDetailResponse>(
      `/users/${userId}`,
      { method: "PATCH", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  changeRole(userId: string, role: UserRole): Promise<RoleUpdateResponse> {
    return apiClient.request<RoleUpdateResponse>(
      `/users/${userId}/role`,
      { method: "PATCH", body: JSON.stringify({ role }) },
      { authenticated: true },
    );
  },

  updateStatus(
    userId: string,
    isActive: boolean,
    reason?: string,
  ): Promise<StatusUpdateResponse> {
    return apiClient.request<StatusUpdateResponse>(
      `/users/${userId}/status`,
      { method: "PATCH", body: JSON.stringify({ is_active: isActive, reason }) },
      { authenticated: true },
    );
  },

  deleteUser(userId: string, reason?: string): Promise<StatusUpdateResponse> {
    const suffix = buildQuery([["reason", reason]]);
    return apiClient.request<StatusUpdateResponse>(
      `/admin/users/${userId}${suffix}`,
      { method: "DELETE" },
      { authenticated: true },
    );
  },

  restoreUser(userId: string): Promise<UserDetailResponse> {
    return apiClient.request<UserDetailResponse>(
      `/admin/users/${userId}/restore`,
      { method: "POST", body: JSON.stringify({}) },
      { authenticated: true },
    );
  },

  listAuditLogs(query: AuditLogQuery = {}): Promise<AuditLogListResponse> {
    const suffix = buildQuery([
      ["page", query.page ?? 1],
      ["page_size", query.pageSize ?? 10],
      ["actor_id", query.actorId],
      ["action", query.action],
      ["entity_type", query.entityType],
      ["entity_id", query.entityId],
      ["created_from", query.createdFrom],
      ["created_to", query.createdTo],
    ]);
    return apiClient.request<AuditLogListResponse>(`/audit-logs${suffix}`, {}, {
      authenticated: true,
    });
  },

  getAuditLog(auditId: string): Promise<AuditLogResponse> {
    return apiClient.request<AuditLogResponse>(`/audit-logs/${auditId}`, {}, {
      authenticated: true,
    });
  },

  getCategory(categoryId: string): Promise<TicketCategoryDetailResponse> {
    return apiClient.request<TicketCategoryDetailResponse>(`/categories/${categoryId}`, {}, {
      authenticated: true,
    });
  },

  createCategory(input: TicketCategoryInput): Promise<TicketCategoryDetailResponse> {
    return apiClient.request<TicketCategoryDetailResponse>(
      "/categories",
      { method: "POST", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  updateCategory(
    categoryId: string,
    input: Partial<TicketCategoryInput>,
  ): Promise<TicketCategoryDetailResponse> {
    return apiClient.request<TicketCategoryDetailResponse>(
      `/categories/${categoryId}`,
      { method: "PATCH", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  deactivateCategory(categoryId: string): Promise<TicketCategoryDetailResponse> {
    return apiClient.request<TicketCategoryDetailResponse>(
      `/categories/${categoryId}`,
      { method: "DELETE" },
      { authenticated: true },
    );
  },

  listArticleCategories(): Promise<KnowledgeCategoryListResponse> {
    return apiClient.request<KnowledgeCategoryListResponse>("/knowledge/categories");
  },

  createKnowledgeCategory(
    input: KnowledgeCategoryInput,
  ): Promise<KnowledgeCategoryResponse> {
    return apiClient.request<KnowledgeCategoryResponse>(
      "/knowledge/categories",
      { method: "POST", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  updateKnowledgeCategory(
    categoryId: string,
    input: Partial<KnowledgeCategoryInput>,
  ): Promise<KnowledgeCategoryResponse> {
    return apiClient.request<KnowledgeCategoryResponse>(
      `/knowledge/categories/${categoryId}`,
      { method: "PATCH", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  deactivateKnowledgeCategory(categoryId: string): Promise<KnowledgeCategoryResponse> {
    return apiClient.request<KnowledgeCategoryResponse>(
      `/knowledge/categories/${categoryId}`,
      { method: "DELETE" },
      { authenticated: true },
    );
  },

  listTags(): Promise<TagListResponse> {
    return apiClient.request<TagListResponse>("/knowledge/tags", {}, {
      authenticated: true,
    });
  },

  createTag(name: string): Promise<TagResponse> {
    return apiClient.request<TagResponse>(
      "/knowledge/tags",
      { method: "POST", body: JSON.stringify({ name }) },
      { authenticated: true },
    );
  },

  deleteTag(tagId: string): Promise<MessageResponse> {
    return apiClient.request<MessageResponse>(`/knowledge/tags/${tagId}`, {
      method: "DELETE",
    }, { authenticated: true });
  },

  listArticles(): Promise<ArticleListResponse> {
    return apiClient.request<ArticleListResponse>("/knowledge/articles?page=1&page_size=100");
  },

  getArticle(slug: string): Promise<ArticleResponse> {
    return apiClient.request<ArticleResponse>(
      `/knowledge/articles/${encodeURIComponent(slug)}`,
    );
  },

  createArticle(input: CreateArticleInput): Promise<ArticleResponse> {
    return apiClient.request<ArticleResponse>(
      "/knowledge/articles",
      { method: "POST", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  updateArticle(articleId: string, input: UpdateArticleInput): Promise<ArticleResponse> {
    return apiClient.request<ArticleResponse>(
      `/knowledge/articles/${articleId}`,
      { method: "PATCH", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  publishArticle(articleId: string): Promise<ArticleResponse> {
    return apiClient.request<ArticleResponse>(
      `/knowledge/articles/${articleId}/publish`,
      { method: "POST", body: JSON.stringify({}) },
      { authenticated: true },
    );
  },

  archiveArticle(articleId: string): Promise<ArticleResponse> {
    return apiClient.request<ArticleResponse>(
      `/knowledge/articles/${articleId}/archive`,
      { method: "POST", body: JSON.stringify({}) },
      { authenticated: true },
    );
  },

  deleteArticle(articleId: string): Promise<MessageResponse> {
    return apiClient.request<MessageResponse>(`/knowledge/articles/${articleId}`, {
      method: "DELETE",
    }, { authenticated: true });
  },

  listFaqCategories(): Promise<FaqCategoryListResponse> {
    return apiClient.request<FaqCategoryListResponse>("/faqs/categories");
  },

  createFaqCategory(input: FaqCategoryInput): Promise<FaqCategoryResponse> {
    return apiClient.request<FaqCategoryResponse>(
      "/faqs/categories",
      { method: "POST", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  updateFaqCategory(
    categoryId: string,
    input: Partial<FaqCategoryInput>,
  ): Promise<FaqCategoryResponse> {
    return apiClient.request<FaqCategoryResponse>(
      `/faqs/categories/${categoryId}`,
      { method: "PATCH", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  deactivateFaqCategory(categoryId: string): Promise<FaqCategoryResponse> {
    return apiClient.request<FaqCategoryResponse>(
      `/faqs/categories/${categoryId}`,
      { method: "DELETE" },
      { authenticated: true },
    );
  },

  listFaqs(): Promise<FaqListResponse> {
    return apiClient.request<FaqListResponse>("/faqs?page=1&page_size=100");
  },

  createFaq(input: CreateFaqInput): Promise<FaqResponse> {
    return apiClient.request<FaqResponse>(
      "/faqs",
      { method: "POST", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  updateFaq(faqId: string, input: UpdateFaqInput): Promise<FaqResponse> {
    return apiClient.request<FaqResponse>(
      `/faqs/${faqId}`,
      { method: "PATCH", body: JSON.stringify(input) },
      { authenticated: true },
    );
  },

  deleteFaq(faqId: string): Promise<MessageResponse> {
    return apiClient.request<MessageResponse>(`/faqs/${faqId}`, {
      method: "DELETE",
    }, { authenticated: true });
  },
};
