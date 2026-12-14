
import mongoose, { Schema, Document } from "mongoose";
import Notification from "./notification.model.js";
import {
    softDeletePlugin,
    getSoftDeleteDate,
    type ISoftDelete
} from "../plugins/softDelete.plugin.js";

export interface IComment extends Document, ISoftDelete {
    user: mongoose.Types.ObjectId;
    post: mongoose.Types.ObjectId;
    content: string;
    parent_id: mongoose.Types.ObjectId | null;
    createdAt: Date;
    updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        post: {
            type: Schema.Types.ObjectId,
            ref: "Post",
            required: true
        },
        content: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 1000
        },
        // null = main comment, otherwise = reply to another comment
        parent_id: {
            type: Schema.Types.ObjectId,
            ref: "Comment",
            default: null
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

commentSchema.index({ post: 1, parent_id: 1, createdAt: -1 });
commentSchema.index({ parent_id: 1, createdAt: 1 });

commentSchema.plugin(softDeletePlugin);

// Soft-deleting a comment cascades to all replies under it
// and to the notifications they triggered
commentSchema.post("findOneAndUpdate", async function (comment: IComment | null) {
    const deletedAt = getSoftDeleteDate(this);

    if (!comment || !deletedAt) return;

    const deletedIds = [comment._id as mongoose.Types.ObjectId];
    let parentIds = [...deletedIds];

    // Collect replies level by level
    while (parentIds.length > 0) {
        const replies = await Comment.find({
            parent_id: { $in: parentIds }
        }).select("_id");

        parentIds = replies.map(
            (reply) => reply._id as mongoose.Types.ObjectId
        );
        deletedIds.push(...parentIds);
    }

    await Promise.all([
        Comment.updateMany(
            { _id: { $in: deletedIds } },
            { $set: { deleted_at: deletedAt } }
        ),
        Notification.updateMany(
            { comment_id: { $in: deletedIds } },
            { $set: { deleted_at: deletedAt } }
        )
    ]);
});

const Comment = mongoose.model<IComment>(
    "Comment",
    commentSchema
);

export default Comment;
