
import { z } from "zod";

export const updateProfileSchema = z.object({
    firstName: z.string().trim().min(2).max(30).optional(),
    lastName: z.string().trim().min(2).max(30).optional(),
    username: z.string()
        .trim()
        .toLowerCase()
        .min(3)
        .max(30)
        .regex(/^[a-z0-9_.]+$/)
        .optional(),
    bio: z.string().max(160).optional(),
    isPrivate: z.boolean().optional()
}).refine(
    data => Object.keys(data).length > 0,
    { message: "At least one field is required" }
);

export const searchUsersSchema = z.object({
    query: z.string().trim().min(1).max(50)
});

export const changePasswordSchema = z.object({
    currentPassword: z.string().min(8),
    newPassword: z.string().min(8).max(64),
    confirmPassword: z.string()
}).refine(
    data => data.newPassword === data.confirmPassword,
    {
        message: "Passwords do not match",
        path: ["confirmPassword"]
    }
).refine(
    data => data.currentPassword !== data.newPassword,
    {
        message: "New password must be different",
        path: ["newPassword"]
    }
);

export type ChangePasswordDTO = z.infer<typeof changePasswordSchema>;


export type UpdateProfileDTO = z.infer<typeof updateProfileSchema>;
