import mongoose, { Schema, Document } from "mongoose";
import Comment from "./comment.model.js";
import Notification from "./notification.model.js";
import {
    softDeletePlugin,
    getSoftDeleteDate,
    type ISoftDelete
} from "../plugins/softDelete.plugin.js";

export interface IPost extends Document, ISoftDelete {
    user: mongoose.Types.ObjectId;
    content: string;
    createdAt: Date;
    updatedAt: Date;
}

const postSchema = new Schema<IPost>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        content: {
            type: String,
            required: true,
            trim: true,
            minlength: 1,
            maxlength: 5000
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

postSchema.plugin(softDeletePlugin);

// Soft-deleting a post hides its comments/replies and its notifications
postSchema.post("findOneAndUpdate", async function (post: IPost | null) {
    const deletedAt = getSoftDeleteDate(this);

    if (!post || !deletedAt) return;

    await Promise.all([
        Comment.updateMany(
            { post: post._id },
            { $set: { deleted_at: deletedAt } }
        ),
        Notification.updateMany(
            { target_id: post._id },
            { $set: { deleted_at: deletedAt } }
        )
    ]);
});

const Post = mongoose.model<IPost>("Post", postSchema);

export default Post;