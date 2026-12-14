
import type { Request, Response } from "express";

import commentService from "./comment.service.js";

import {
    createCommentSchema,
    updateCommentSchema
} from "./comment.validation.js";

class CommentController {

    // CREATE COMMENT
    async createComment(req: Request, res: Response) {
        try {
            const postId = req.params.postId;

            if (typeof postId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid post ID"
                });
            }

            const validation = createCommentSchema.safeParse(req.body);

            if (!validation.success) {
                return res.status(400).json({
                    success: false,
                    errors: validation.error.issues
                });
            }

            const result = await commentService.createComment(
                req.userId!,
                postId,
                validation.data
            );

            return res.status(201).json({
                success: true,
                ...result
            });

        } catch (error) {
            const message = (error as Error).message;

            return res.status(
                message.includes("not found") ? 404 : 400
            ).json({
                success: false,
                message
            });
        }
    }

    // GET POST COMMENTS
    async getPostComments(req: Request, res: Response) {
        try {
            const postId = req.params.postId;

            if (typeof postId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid post ID"
                });
            }

            const result = await commentService.getPostComments(postId);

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

    // GET SINGLE COMMENT
    async getSingleComment(req: Request, res: Response) {
        try {
            const commentId = req.params.commentId;

            if (typeof commentId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid comment ID"
                });
            }

            const result = await commentService.getSingleComment(commentId);

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error) {
            const message = (error as Error).message;

            const status =
                message === "Comment not found" ? 404 : 400;

            return res.status(status).json({
                success: false,
                message
            });
        }
    }

    // GET REPLIES OF A COMMENT
    async getCommentReplies(req: Request, res: Response) {
        try {
            const commentId = req.params.commentId;

            if (typeof commentId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid comment ID"
                });
            }

            const result = await commentService.getCommentReplies(commentId);

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error) {
            const message = (error as Error).message;

            return res.status(
                message === "Comment not found" ? 404 : 400
            ).json({
                success: false,
                message
            });
        }
    }

    // UPDATE COMMENT
    async updateComment(req: Request, res: Response) {
        try {
            const commentId = req.params.commentId;

            if (typeof commentId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid comment ID"
                });
            }

            const validation = updateCommentSchema.safeParse(req.body);

            if (!validation.success) {
                return res.status(400).json({
                    success: false,
                    errors: validation.error.issues
                });
            }

            const result = await commentService.updateComment(
                req.userId!,
                commentId,
                validation.data
            );

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error) {
            const message = (error as Error).message;

            const status =
                message === "Comment not found" ? 404 :
                message.includes("owner") ? 403 : 400;

            return res.status(status).json({
                success: false,
                message
            });
        }
    }

    // DELETE COMMENT
    async deleteComment(req: Request, res: Response) {
        try {
            const commentId = req.params.commentId;

            if (typeof commentId !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid comment ID"
                });
            }

            const result = await commentService.deleteComment(
                req.userId!,
                commentId
            );

            return res.status(200).json({
                success: true,
                ...result
            });

        } catch (error) {
            const message = (error as Error).message;

            const status =
                message === "Comment not found" ? 404 :
                message.includes("not allowed") ? 403 : 400;

            return res.status(status).json({
                success: false,
                message
            });
        }
    }
}

export default new CommentController();
