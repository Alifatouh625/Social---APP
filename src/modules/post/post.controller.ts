
import type { Request, Response } from "express";
import postService from "./post.service.js";

import {
    createPostSchema,
    updatePostSchema
} from "./post.validation.js";

class PostController {

    async createPost(req: Request, res: Response) {
        try {
            const validation = createPostSchema.safeParse(req.body);

            if (!validation.success) {
                return res.status(400).json({
                    success: false,
                    errors: validation.error.issues
                });
            }

            const result = await postService.createPost(
                req.userId!,
                validation.data
            );

            return res.status(201).json({
                success: true,
                ...result
            });
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: (error as Error).message
            });
        }
    }

    async getAllPosts(req: Request, res: Response) {
        try {
            const result = await postService.getAllPosts(req.userId!);

            return res.status(200).json({
                success: true,
                ...result
            });
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: (error as Error).message
            });
        }
    }

    async getFeed(req: Request, res: Response) {
        try {
            const result = await postService.getFeed(req.userId!);

            return res.status(200).json({
                success: true,
                ...result
            });
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: (error as Error).message
            });
        }
    }

    async getSinglePost(req: Request, res: Response) {
        try {
            const postId = req.params.postId;

            if (typeof postId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid post ID"
                });
            }

            const result = await postService.getSinglePost(
                req.userId!,
                postId
            );

            return res.status(200).json({
                success: true,
                ...result
            });
        } catch (error) {
            const message = (error as Error).message;

            return res.status(
                message === "Post not found" ? 404 : 400
            ).json({
                success: false,
                message
            });
        }
    }

    async updatePost(req: Request, res: Response) {
        try {
            const postId = req.params.postId;

            if (typeof postId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid post ID"
                });
            }

            const validation = updatePostSchema.safeParse(req.body);

            if (!validation.success) {
                return res.status(400).json({
                    success: false,
                    errors: validation.error.issues
                });
            }

            const result = await postService.updatePost(
                req.userId!,
                postId,
                validation.data
            );

            return res.status(200).json({
                success: true,
                ...result
            });
        } catch (error) {
            const message = (error as Error).message;

            const status =
                message === "Post not found" ? 404 :
                message.includes("owner") ? 403 : 400;

            return res.status(status).json({
                success: false,
                message
            });
        }
    }

    async deletePost(req: Request, res: Response) {
        try {
            const postId = req.params.postId;

            if (typeof postId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid post ID"
                });
            }

            const result = await postService.deletePost(
                req.userId!,
                postId
            );

            return res.status(200).json({
                success: true,
                ...result
            });
        } catch (error) {
            const message = (error as Error).message;

            const status =
                message === "Post not found" ? 404 :
                message.includes("owner") ? 403 : 400;

            return res.status(status).json({
                success: false,
                message
            });
        }
    }

    async likePost(req: Request, res: Response) {
        try {
            const postId = req.params.postId;

            if (typeof postId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid post ID"
                });
            }

            const result = await postService.likePost(
                req.userId!,
                postId
            );

            return res.status(201).json({
                success: true,
                ...result
            });
        } catch (error) {
            const message = (error as Error).message;

            return res.status(
                message === "Post not found" ? 404 : 400
            ).json({
                success: false,
                message
            });
        }
    }

    async unlikePost(req: Request, res: Response) {
        try {
            const postId = req.params.postId;

            if (typeof postId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid post ID"
                });
            }

            const result = await postService.unlikePost(
                req.userId!,
                postId
            );

            return res.status(200).json({
                success: true,
                ...result
            });
        } catch (error) {
            const message = (error as Error).message;

            const status =
                message === "Post not found" ? 404 : 400;

            return res.status(status).json({
                success: false,
                message
            });
        }
    }

    async getPostLikes(req: Request, res: Response) {
        try {
            const postId = req.params.postId;

            if (typeof postId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid post ID"
                });
            }

            const result = await postService.getPostLikes(postId);

            return res.status(200).json({
                success: true,
                ...result
            });
        } catch (error) {
            const message = (error as Error).message;

            return res.status(
                message === "Post not found" ? 404 : 400
            ).json({
                success: false,
                message
            });
        }
    }
}

export default new PostController();
