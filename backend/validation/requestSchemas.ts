import { z } from "zod";

export const RoleSchema = z.enum(["Creator", "Reviewer"], {
  errorMap: () => ({
    message: "Role must be either 'Creator' or 'Reviewer'.",
  }),
});

export const RequestStatusSchema = z.enum(
  ["Draft", "Submitted", "Approved", "Rejected", "Cancelled"],
  {
    errorMap: () => ({
      message:
        "Status must be one of Draft, Submitted, Approved, Rejected, or Cancelled.",
    }),
  }
);

export const ActorHeadersSchema = z.object({
  id: z
    .string({ required_error: "Missing x-user-id header." })
    .trim()
    .min(1, "x-user-id header cannot be empty.")
    .max(64, "x-user-id header must be 64 characters or fewer."),
  role: RoleSchema,
});

export const CreateRequestSchema = z.object({
  title: z
    .string({ required_error: "Title is required." })
    .trim()
    .min(3, "Title must be at least 3 characters long.")
    .max(120, "Title must be 120 characters or fewer."),
  description: z
    .string({ required_error: "Description is required." })
    .trim()
    .min(10, "Description must be at least 10 characters long.")
    .max(2000, "Description must be 2000 characters or fewer."),
});

export const UpdateDraftSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters long.")
      .max(120, "Title must be 120 characters or fewer.")
      .optional(),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters long.")
      .max(2000, "Description must be 2000 characters or fewer.")
      .optional(),
  })
  .refine(
    (data) => data.title !== undefined || data.description !== undefined,
    {
      message: "At least one of title or description must be provided.",
    }
  );

export const TransitionNoteSchema = z.object({
  note: z
    .string()
    .trim()
    .max(500, "Note must be 500 characters or fewer.")
    .optional(),
});

export const StatusTransitionPayloadSchema = z.object({
  targetStatus: RequestStatusSchema,
  note: z
    .string()
    .trim()
    .max(500, "Note must be 500 characters or fewer.")
    .optional(),
});

export const ListRequestsQuerySchema = z.object({
  status: RequestStatusSchema.optional(),
  search: z.string().trim().max(120).optional(),
});

export const RequestIdSchema = z
  .string()
  .trim()
  .min(1, "Request ID is required.")
  .max(64, "Request ID is invalid.");
