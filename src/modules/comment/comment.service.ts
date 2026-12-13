
import mongoose from "mongoose";

import Comment from "../../DB/model/comment.model.js";
import Post from "../../DB/model/post.model.js";
import notificationService from "../notification/notification.service.js";

import type {
    CreateCommentDTO,
    UpdateCommentDTO
} from "./comment.validation.js";

class CommentService {

    // CREATE COMMENT
    async createComment(
        userId: string,
        postId: string,
        data: CreateCommentDTO
    ) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new Error("Invalid post ID");
        }

        const post = await Post.findById(postId);

        if (!post) {
            throw new Error("Post not found");
        }

        const comment = await Comment.create({
            user: userId,
            post: postId,
            content: data.content
        });

        // Create notification for post owner
        if (post.user.toString() !== userId) {
            await notificationService.createNotification({
                recipient_id: post.user.toString(),
                sender_id: userId,
                type: "comment",
                target_id: postId
            });
        }

        return {
            message: "Comment created successfully",
            comment
        };
    }

    // GET ALL COMMENTS OF A POST
    async getPostComments(postId: string) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new Error("Invalid post ID");
        }

        const post = await Post.findById(postId);

        if (!post) {
            throw new Error("Post not found");
        }

        const comments = await Comment.find({ post: postId })
            .populate(
                "user",
                "firstName lastName username profilePicture"
            )
            .sort({ createdAt: -1 });

        return {
            count: comments.length,
            comments
        };
    }

    // GET SINGLE COMMENT
    async getSingleComment(commentId: string) {
        if (!mongoose.Types.ObjectId.isValid(commentId)) {
            throw new Error("Invalid comment ID");
        }

        const comment = await Comment.findById(commentId)
            .populate(
                "user",
                "firstName lastName username profilePicture"
            );

        if (!comment) {
            throw new Error("Comment not found");
        }

        return { comment };
    }

    // UPDATE COMMENT
    async updateComment(
        userId: string,
        commentId: string,
        data: UpdateCommentDTO
    ) {
        if (!mongoose.Types.ObjectId.isValid(commentId)) {
            throw new Error("Invalid comment ID");
        }

        const comment = await Comment.findOneAndUpdate(
            {
                _id: commentId,
                user: userId
            },
            {
                $set: {
                    content: data.content
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!comment) {
            const exists = await Comment.exists({ _id: commentId });

            if (!exists) {
                throw new Error("Comment not found");
            }

            throw new Error("You are not the owner of this comment");
        }

        return {
            message: "Comment updated successfully",
            comment
        };
    }

    // DELETE COMMENT
    async deleteComment(userId: string, commentId: string) {
        if (!mongoose.Types.ObjectId.isValid(commentId)) {
            throw new Error("Invalid comment ID");
        }

        const comment = await Comment.findById(commentId);

        if (!comment) {
            throw new Error("Comment not found");
        }

        const post = await Post.findById(comment.post);

        if (
            comment.user.toString() !== userId &&
            post?.user.toString() !== userId
        ) {
            throw new Error(
                "You are not allowed to delete this comment"
            );
        }

        await Comment.findByIdAndDelete(commentId);

        return {
            message: "Comment deleted successfully"
        };
    }
}

export default new CommentService();
