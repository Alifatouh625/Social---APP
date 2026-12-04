import mongoose, { Schema, Document } from "mongoose";

export interface IPost extends Document {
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

const Post = mongoose.model<IPost>("Post", postSchema);

export default Post;