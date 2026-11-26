
import type { Request, Response } from "express";

import userService from "./user.service.js";

import {
    updateProfileSchema,
    searchUsersSchema
} from "./user.validation.js";

import {
    changePasswordSchema
} from "./user.validation.js";

class UserController {

    // GET MY PROFILE
    async getProfile(req: Request, res: Response) {

        try {
            const result = await userService.getProfile(req.userId!);

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error: unknown) {
            const message = error instanceof Error
                ? error.message
                : "Something went wrong";

            return res.status(message === "User not found" ? 404 : 500)
                .json({ success: false, message });
        }
    }

    // UPDATE PROFILE
    async updateProfile(req: Request, res: Response) {

        const validation = updateProfileSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: validation.error.issues
            });
        }

        try {
            const result = await userService.updateProfile(
                req.userId!,
                validation.data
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
                message === "Username already exists" ? 409 : 500;

            return res.status(statusCode).json({
                success: false,
                message
            });
        }
    }

    // SEARCH USERS
    async searchUsers(req: Request, res: Response) {

        const validation = searchUsersSchema.safeParse(req.query);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid search query",
                errors: validation.error.issues
            });
        }

        try {
            const result = await userService.searchUsers(
                validation.data.query,
                req.userId!
            );

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch {
            return res.status(500).json({
                success: false,
                message: "Something went wrong"
            });
        }
    }

  
    // FOLLOW USER
    async followUser(req: Request, res: Response) {

        const targetId = req.params.userId;

        if (typeof targetId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        try {
            const result = await userService.followUser(
                req.userId!,
                targetId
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
                message === "Already following this user" ? 409 :
                message === "You cannot follow yourself" ? 400 :
                message === "Private account follow requests are not supported yet" ? 403 : 500;

            return res.status(statusCode).json({
                success: false,
                message
            });
        }
    }


    
    // UNFOLLOW USER
    async unfollowUser(req: Request, res: Response) {

        const targetId = req.params.userId;

        if (typeof targetId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        try {
            const result = await userService.unfollowUser(
                req.userId!,
                targetId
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
                message === "You are not following this user" ? 404 :
                message === "Invalid user ID" ? 400 : 500;

            return res.status(statusCode).json({
                success: false,
                message
            });
        }
    }

    // UPLOAD PROFILE PICTURE
    async uploadProfilePicture(req: Request, res: Response) {

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Profile picture is required"
            });
        }

        try {
            const result = await userService.uploadProfilePicture(
                req.userId!,
                req.file.filename
            );

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error: unknown) {
            const message = error instanceof Error
                ? error.message
                : "Something went wrong";

            return res.status(
                message === "User not found" ? 404 : 500
            ).json({
                success: false,
                message
            });
        }
    }

    // CHANGE PASSWORD
    async changePassword(req: Request, res: Response) {

        const validation = changePasswordSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: validation.error.issues
            });
        }

        try {
            const result = await userService.changePassword(
                req.userId!,
                validation.data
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
                message === "Current password is incorrect" ? 401 :
                message === "Password change is unavailable for this account" ? 400 : 500;

            return res.status(statusCode).json({
                success: false,
                message
            });
        }
    }

    // GET FOLLOW REQUESTS
    async getFollowRequests(req: Request, res: Response) {

        try {
            const result = await userService.getFollowRequests(
                req.userId!
            );

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch {
            return res.status(500).json({
                success: false,
                message: "Something went wrong"
            });
        }
    }

    // ACCEPT FOLLOW REQUEST
    async acceptFollowRequest(req: Request, res: Response) {

        const requestId = req.params.requestId;

        if (typeof requestId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID"
            });
        }

        try {
            const result = await userService.acceptFollowRequest(
                req.userId!,
                requestId
            );

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error: unknown) {
            const message = error instanceof Error
                ? error.message
                : "Something went wrong";

            return res.status(
                message === "Pending follow request not found" ? 404 : 500
            ).json({
                success: false,
                message
            });
        }
    }

    // REJECT FOLLOW REQUEST
    async rejectFollowRequest(req: Request, res: Response) {

        const requestId = req.params.requestId;

        if (typeof requestId !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID"
            });
        }

        try {
            const result = await userService.rejectFollowRequest(
                req.userId!,
                requestId
            );

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error: unknown) {
            const message = error instanceof Error
                ? error.message
                : "Something went wrong";

            return res.status(
                message === "Pending follow request not found" ? 404 : 500
            ).json({
                success: false,
                message
            });
        }
    }


}

export default new UserController();
