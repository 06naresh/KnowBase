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

export type TicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "WAITING_FOR_CUSTOMER"
  | "RESOLVED"
  | "CLOSED";

export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface TicketCategoryBrief {
  id: string;
  name: string;
}

export interface TicketCategoryListResponse {
  data: TicketCategoryBrief[];
  message: string;
}

export interface TicketCustomerBrief extends UserData {}

export interface TicketAssignmentSummary {
  id: string;
  assigned_to: string | null;
  assigned_to_name: string | null;
  assigned_by: string;
  assigned_by_name: string | null;
  assigned_at: string;
  unassigned_at: string | null;
  assignment_note: string | null;
}

export interface TicketData {
  id: string;
  ticket_number: number;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategoryBrief | null;
  customer: TicketCustomerBrief;
  current_assignment?: TicketAssignmentSummary | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  closed_at: string | null;
}

export interface PublicMessageData {
  id: string;
  sender_id: string;
  sender_name: string;
  message: string;
  created_at: string;
}

export interface AttachmentData {
  id: string;
  original_filename: string;
  content_type: string;
  file_size: number;
  uploaded_by: string;
  created_at: string;
}

export interface TicketDetailData extends TicketData {
  messages: PublicMessageData[];
  attachments: AttachmentData[];
}

export interface TicketCreatedData {
  id: string;
  ticket_number: number;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  created_at: string;
}

export interface TicketListResponse {
  data: TicketData[];
  pagination: Pagination;
}

export interface TicketResponse {
  data: TicketDetailData;
  message: string;
}

export interface TicketCreatedResponse {
  data: TicketCreatedData;
  message: string;
}

export interface PublicMessageListResponse {
  data: PublicMessageData[];
  message: string;
}

export interface PublicMessageResponse {
  data: PublicMessageData;
  message: string;
}

export interface InternalNoteData {
  id: string;
  author_id: string;
  author_name: string;
  note: string;
  created_at: string;
}

export interface InternalNoteListResponse {
  data: InternalNoteData[];
  message: string;
}

export interface InternalNoteResponse {
  data: InternalNoteData;
  message: string;
}

export interface TicketStatusHistoryData {
  id: string;
  old_status: TicketStatus | null;
  new_status: TicketStatus;
  changed_by: string;
  change_reason: string | null;
  created_at: string;
}

export interface TicketFieldChangeData {
  id: string;
  field: string;
  old_value: string | null;
  new_value: string;
  changed_by: string;
  change_reason: string | null;
  created_at: string;
}

export interface TicketHistoryData {
  status_changes: TicketStatusHistoryData[];
  assignment_changes: TicketAssignmentSummary[];
  priority_changes: TicketFieldChangeData[];
}

export interface TicketHistoryResponse {
  data: TicketHistoryData;
  message: string;
}

export interface AssignmentListResponse {
  data: TicketAssignmentSummary[];
  message: string;
}

export interface AssignmentResponse {
  data: TicketAssignmentSummary;
  message: string;
}

export interface AttachmentListResponse {
  data: AttachmentData[];
  message: string;
}

export interface AttachmentResponse {
  data: AttachmentData;
  message: string;
}

export interface AttachmentDeleteResponse {
  data: { id: string; deleted: boolean };
  message: string;
}

export interface UserDetailData extends UserData {
  is_active: boolean;
  created_at: string;
  is_verified: boolean;
  updated_at: string;
  last_login_at: string | null;
  deleted_at: string | null;
  phone: string | null;
  avatar_url: string | null;
  timezone: string | null;
}

export interface UserDetailResponse {
  data: UserDetailData;
  message: string;
}

export interface UpdateProfileInput {
  first_name?: string;
  last_name?: string | null;
  phone?: string | null;
  avatar_url?: string | null;
  timezone?: string | null;
}

export interface NotificationData {
  id: string;
  title: string;
  message: string;
  notification_type: string;
  related_ticket_id: string | null;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
}

export interface NotificationListResponse {
  data: NotificationData[];
  pagination: Pagination;
}

export interface NotificationResponse {
  data: NotificationData;
  message: string;
}

export interface MarkAllReadResponse {
  data: { updated_count: number };
  message: string;
}

export interface NotificationDeleteResponse {
  data: { id: string; deleted: boolean };
  message: string;
}
