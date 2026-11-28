import { z } from "zod";

export const adminRoleSchema = z.enum(["CUSTOMER", "AGENT", "ADMIN"]);

export const createUserSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required").max(100),
  last_name: z.string().trim().max(100).optional(),
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(128, "Password must be at most 128 characters"),
  role: adminRoleSchema,
});

export type CreateUserFormValues = z.infer<typeof createUserSchema>;

export const roleChangeSchema = z.object({
  role: adminRoleSchema,
});

export type RoleChangeFormValues = z.infer<typeof roleChangeSchema>;

export const reasonSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export type ReasonFormValues = z.infer<typeof reasonSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  description: z.string().trim().max(500).optional(),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

export const articleSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  summary: z.string().trim().max(500).optional(),
  content: z.string().trim().min(1, "Content is required"),
  category_id: z.string().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  is_featured: z.boolean().optional(),
});

export type ArticleFormValues = z.infer<typeof articleSchema>;

export const faqSchema = z.object({
  question: z.string().trim().min(1, "Question is required").max(300),
  answer: z.string().trim().min(1, "Answer is required"),
  category_id: z.string().optional(),
  display_order: z.coerce.number().int().min(0).max(1_000_000).default(0),
  is_published: z.boolean().default(false),
});

export type FaqFormValues = z.infer<typeof faqSchema>;
