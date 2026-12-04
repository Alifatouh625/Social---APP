
import mongoose, { Schema, Document } from "mongoose";

export interface IComment extends Document {
    user: mongoose.Types.ObjectId;
    post: mongoose.Types.ObjectId;
    content: string;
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
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

commentSchema.index({ post: 1, createdAt: -1 });

const Comment = mongoose.model<IComment>(
    "Comment",
    commentSchema
);

export default Comment;
