import { z } from "zod";

export const createPostSchema = z.object({
    content: z.string().trim().min(1).max(5000)
});

export const updatePostSchema = z.object({
    content: z.string().trim().min(1).max(5000)
});

export type CreatePostDTO = z.infer<typeof createPostSchema>;
export type UpdatePostDTO = z.infer<typeof updatePostSchema>;