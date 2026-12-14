
import { z } from "zod";

export const createCommentSchema = z.object({
    content: z.string()
        .trim()
        .min(1, "Comment content is required")
        .max(1000, "Comment cannot exceed 1000 characters"),
    // Send it only when the comment is a reply
    parent_id: z.string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid parent comment ID")
        .nullish()
});

export const updateCommentSchema = z.object({
    content: z.string()
        .trim()
        .min(1, "Comment content is required")
        .max(1000, "Comment cannot exceed 1000 characters")
});

export type CreateCommentDTO = z.infer<typeof createCommentSchema>;
export type UpdateCommentDTO = z.infer<typeof updateCommentSchema>;
