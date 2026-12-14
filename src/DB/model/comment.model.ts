
import mongoose, { Schema, Document } from "mongoose";

export interface IComment extends Document {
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

const Comment = mongoose.model<IComment>(
    "Comment",
    commentSchema
);

export default Comment;
