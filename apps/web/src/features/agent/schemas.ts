import { z } from "zod";

export const internalNoteSchema = z.object({
  note: z
    .string()
    .trim()
    .min(1, "Enter an internal note")
    .max(10_000, "Note must be at most 10,000 characters"),
});

export const assignmentSchema = z.object({
  assigned_to: z
    .string()
    .trim()
    .min(1, "Choose an assignee")
    .refine(
      (value) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          value,
        ),
      { message: "Choose a valid assignee" },
    ),
  assignment_note: z
    .string()
    .trim()
    .max(1000, "Assignment note must be at most 1,000 characters")
    .optional(),
});

export type InternalNoteFormValues = z.infer<typeof internalNoteSchema>;
export type AssignmentFormValues = z.infer<typeof assignmentSchema>;
