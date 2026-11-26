
import type { Request, Response } from "express";

import authService from "./auth.service.js";

import {
    registerSchema,
    verifyEmailSchema,
    resendOTPSchema,
    loginSchema,
    refreshTokenSchema,
    logoutSchema
} from "./auth.validation.js";

class AuthController {

    // REGISTER
    async register(req: Request, res: Response) {

        const validation = registerSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: validation.error.issues
            });
        }

        try {
            const result = await authService.register(validation.data);

            return res.status(201).json({
                success: true,
                ...result
            });

        } catch (error: unknown) {

            const message = error instanceof Error
                ? error.message
                : "Something went wrong";

            const isConflict = [
                "Email already exists",
                "Username already exists"
            ].includes(message);

            return res.status(isConflict ? 409 : 500).json({
                success: false,
                message
            });
        }
    }

    // VERIFY EMAIL
    async verifyEmail(req: Request, res: Response) {

        const validation = verifyEmailSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: validation.error.issues
            });
        }

        try {
            const result = await authService.verifyEmail(
                validation.data.email,
                validation.data.otp
            );

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error: unknown) {

            const message = error instanceof Error
                ? error.message
                : "Something went wrong";

            const statusCode =
                message === "User not found" ? 404 :
                message === "Email already verified" ? 409 :
                [
                    "Invalid OTP",
                    "OTP expired or invalid",
                    "Maximum OTP attempts exceeded"
                ].includes(message) ? 400 : 500;

            return res.status(statusCode).json({
                success: false,
                message
            });
        }
    }

    // RESEND OTP
    async resendOTP(req: Request, res: Response) {

        const validation = resendOTPSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: validation.error.issues
            });
        }

        try {
            const result = await authService.resendOTP(
                validation.data.email
            );

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error: unknown) {

            const message = error instanceof Error
                ? error.message
                : "Something went wrong";

            const statusCode =
                message === "User not found" ? 404 :
                message === "Email already verified" ? 409 :
                message === "Please wait before requesting another OTP" ? 429 : 500;

            return res.status(statusCode).json({
                success: false,
                message
            });
        }
    }

    // LOGIN
    async login(req: Request, res: Response) {

        const validation = loginSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: validation.error.issues
            });
        }

        try {
            const result = await authService.login(validation.data);

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error: unknown) {

            const message = error instanceof Error
                ? error.message
                : "Something went wrong";

            const statusCode =
                message === "Please verify your email first" ? 403 :
                message === "Invalid email or password" ? 401 :
                500;

            return res.status(statusCode).json({
                success: false,
                message
            });
        }
    }

    // REFRESH TOKEN
    async refreshToken(req: Request, res: Response) {

        const validation = refreshTokenSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: validation.error.issues
            });
        }

        try {
            const result = await authService.refreshToken(
                validation.data.refreshToken
            );

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error: unknown) {

            const message = error instanceof Error
                ? error.message
                : "Something went wrong";

            const statusCode =
                message === "JWT secrets are missing" ? 500 : 401;

            return res.status(statusCode).json({
                success: false,
                message
            });
        }
    }

    // LOGOUT
    async logout(req: Request, res: Response) {

        const validation = logoutSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: validation.error.issues
            });
        }

        try {
            const result = await authService.logout(
                validation.data.refreshToken
            );

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error: unknown) {

            const message = error instanceof Error
                ? error.message
                : "Something went wrong";

            const statusCode =
                message === "JWT refresh secret is missing" ? 500 : 401;

            return res.status(statusCode).json({
                success: false,
                message
            });
        }
    }
}

export default new AuthController();
