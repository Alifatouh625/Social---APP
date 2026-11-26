
import { z } from "zod";

export const registerSchema = z.object({
    firstName: z.string().trim().min(2).max(30),
    lastName: z.string().trim().min(2).max(30),

    username: z.string()
        .trim()
        .toLowerCase()
        .min(3)
        .max(30)
        .regex(/^[a-z0-9_.]+$/),

    email: z.email().trim().toLowerCase(),

    password: z.string().min(8).max(64),

    confirmPassword: z.string()
}).refine(
    (data) => data.password === data.confirmPassword,
    {
        message: "Passwords do not match",
        path: ["confirmPassword"]
    }
);
export const verifyEmailSchema = z.object({
    email: z.email().trim().toLowerCase(),
    otp: z.string().length(6).regex(/^\d{6}$/)
});

export const resendOTPSchema = z.object({
    email: z.email().trim().toLowerCase()
});

// LOGIN VALIDATION
export const loginSchema = z.object({
    email: z.email().trim().toLowerCase(),
    password: z.string().min(8)
});

export const refreshTokenSchema = z.object({
    refreshToken: z.string().min(1)
});

export const logoutSchema = z.object({
    refreshToken: z.string().min(1)
});

export type RefreshTokenDTO = z.infer<typeof refreshTokenSchema>;
export type LogoutDTO = z.infer<typeof logoutSchema>;
export type LoginDTO = z.infer<typeof loginSchema>;
export type RegisterDTO = z.infer<typeof registerSchema>;
