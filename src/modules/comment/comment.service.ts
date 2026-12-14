
import mongoose from "mongoose";

import Comment, { type IComment } from "../../DB/model/comment.model.js";
import Post from "../../DB/model/post.model.js";
import notificationService from "../notification/notification.service.js";

import type {
    CreateCommentDTO,
    UpdateCommentDTO
} from "./comment.validation.js";

class CommentService {

    // CREATE COMMENT OR REPLY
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

        // If it is a reply, the parent must be a comment on the same post
        const parent = data.parent_id
            ? await Comment.findOne({ _id: data.parent_id, post: postId })
            : null;

        if (data.parent_id && !parent) {
            throw new Error("Parent comment not found");
        }

        const comment = await Comment.create({
            user: userId,
            post: postId,
            content: data.content,
            parent_id: parent ? parent._id : null
        });

        // Comment -> notify post owner, Reply -> notify parent comment owner
        const recipientId = (parent ? parent.user : post.user).toString();

        if (recipientId !== userId) {
            await notificationService.createNotification({
                recipient_id: recipientId,
                sender_id: userId,
                type: parent ? "reply" : "comment",
                target_id: postId,
                comment_id: comment._id.toString()
            });
        }

        return {
            message: parent
                ? "Reply created successfully"
                : "Comment created successfully",
            comment
        };
    }

    // GET MAIN COMMENTS OF A POST WITH NESTED REPLIES
    async getPostComments(postId: string) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new Error("Invalid post ID");
        }

        const post = await Post.findById(postId);

        if (!post) {
            throw new Error("Post not found");
        }

        // Main comments: newest first
        const mainComments = await Comment.find({
            post: postId,
            parent_id: null
        })
            .populate(
                "user",
                "firstName lastName username profilePicture"
            )
            .sort({ createdAt: -1 });

        // Replies: oldest first, to read like a conversation
        const replies = await Comment.find({
            post: postId,
            parent_id: { $ne: null }
        })
            .populate(
                "user",
                "firstName lastName username profilePicture"
            )
            .sort({ createdAt: 1 });

        // Group replies by their parent (parent_id = comment.id)
        const repliesMap = new Map<string, IComment[]>();

        for (const reply of replies) {
            const parentId = reply.parent_id!.toString();
            const siblings = repliesMap.get(parentId) ?? [];

            siblings.push(reply);
            repliesMap.set(parentId, siblings);
        }

        const withReplies = (comment: IComment): object => ({
            ...comment.toObject(),
            replies: (repliesMap.get(comment._id.toString()) ?? []).map(withReplies)
        });

        return {
            count: mainComments.length,
            comments: mainComments.map(withReplies)
        };
    }

    // GET DIRECT REPLIES OF A COMMENT
    async getCommentReplies(commentId: string) {
        if (!mongoose.Types.ObjectId.isValid(commentId)) {
            throw new Error("Invalid comment ID");
        }

        const exists = await Comment.exists({ _id: commentId });

        if (!exists) {
            throw new Error("Comment not found");
        }

        const replies = await Comment.find({ parent_id: commentId })
            .populate(
                "user",
                "firstName lastName username profilePicture"
            )
            .sort({ createdAt: 1 });

        return {
            count: replies.length,
            replies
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

    // DELETE COMMENT + ITS REPLIES + THEIR NOTIFICATIONS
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

        // Collect the comment and all replies under it, level by level
        const idsToDelete = [comment._id as mongoose.Types.ObjectId];
        let parentIds = idsToDelete;

        while (parentIds.length > 0) {
            const replies = await Comment.find({
                parent_id: { $in: parentIds }
            }).select("_id");

            parentIds = replies.map(
                (reply) => reply._id as mongoose.Types.ObjectId
            );
            idsToDelete.push(...parentIds);
        }

        await Comment.deleteMany({ _id: { $in: idsToDelete } });
        await notificationService.deleteByComments(idsToDelete);

        return {
            message: "Comment deleted successfully",
            deletedReplies: idsToDelete.length - 1
        };
    }
}

export default new CommentService();
