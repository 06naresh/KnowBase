import { z } from "zod";

export const createTicketSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(5, "Subject must be at least 5 characters")
    .max(255, "Subject must be at most 255 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters"),
  category_id: z
    .string()
    .min(1, "Choose a category")
    .refine(
      (value) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          value,
        ),
      { message: "Choose a valid category" },
    ),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
});

export const publicReplySchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Enter a message")
    .max(10_000, "Message must be at most 10,000 characters"),
});

export const reopenTicketSchema = z.object({
  reason: z.string().trim().max(500, "Reason must be at most 500 characters").optional(),
});

export type CreateTicketFormValues = z.infer<typeof createTicketSchema>;
export type PublicReplyFormValues = z.infer<typeof publicReplySchema>;
export type ReopenTicketFormValues = z.infer<typeof reopenTicketSchema>;
