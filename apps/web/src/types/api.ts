export interface Pagination {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export type UserRole = "CUSTOMER" | "AGENT" | "ADMIN";

export interface UserData {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string;
  role: UserRole;
}

export interface RegisterData {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string;
  role: "CUSTOMER";
}

export interface RegisterResponse {
  data: RegisterData;
  message: string;
}

export interface TokenData {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  user: UserData;
}

export interface LoginResponse {
  data: TokenData;
}

export interface MessageResponse {
  message: string;
}

export interface CategoryBrief {
  id: string;
  name: string;
  slug: string;
}

export interface TagData {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export interface AuthorBrief {
  id: string;
  first_name: string;
  last_name: string | null;
}

export interface ArticleSummary {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  status: string;
  is_featured: boolean;
  view_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  category: CategoryBrief | null;
  tags: TagData[];
}

export interface ArticleDetail extends ArticleSummary {
  content: string;
  author: AuthorBrief;
  related_articles: ArticleSummary[];
}

export interface ArticleListResponse {
  data: ArticleSummary[];
  pagination: Pagination;
}

export interface ArticleResponse {
  data: ArticleDetail;
  message: string;
}

export interface KnowledgeCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeCategoryListResponse {
  data: KnowledgeCategory[];
  message: string;
}

export interface FaqCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FaqCategoryListResponse {
  data: FaqCategory[];
  message: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: CategoryBrief | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface FaqListResponse {
  data: FaqItem[];
  pagination: Pagination;
}
