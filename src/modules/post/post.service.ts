
import mongoose from "mongoose";
import Post from "../../DB/model/post.model.js";
import Comment from "../../DB/model/comment.model.js";
import type {
    CreatePostDTO,
    UpdatePostDTO
} from "./post.validation.js";

class PostService {

    // CREATE POST
    async createPost(userId: string, data: CreatePostDTO) {
        const post = await Post.create({
            user: userId,
            content: data.content
        });

        return {
            message: "Post created successfully",
            post
        };
    }

    // GET ALL POSTS OF LOGGED-IN USER
    async getAllPosts(userId: string) {
        const posts = await Post.find({ user: userId })
            .sort({ createdAt: -1 });

        return {
            count: posts.length,
            posts
        };
    }

    // GET SINGLE POST
    async getSinglePost(postId: string) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new Error("Invalid post ID");
        }

        const post = await Post.findById(postId)
            .populate(
                "user",
                "firstName lastName username profilePicture"
            );

        if (!post) {
            throw new Error("Post not found");
        }

        return { post };
    }

    // UPDATE POST
    async updatePost(
        userId: string,
        postId: string,
        data: UpdatePostDTO
    ) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new Error("Invalid post ID");
        }

        const post = await Post.findOneAndUpdate(
            {
                _id: postId,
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

        if (!post) {
            const exists = await Post.exists({ _id: postId });

            if (!exists) {
                throw new Error("Post not found");
            }

            throw new Error("You are not the owner of this post");
        }

        return {
            message: "Post updated successfully",
            post
        };
    }

    // DELETE POST
    async deletePost(userId: string, postId: string) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new Error("Invalid post ID");
        }

        const post = await Post.findOneAndDelete({
            _id: postId,
            user: userId
        });

        if (!post) {
            const exists = await Post.exists({ _id: postId });

            if (!exists) {
                throw new Error("Post not found");
            }

            throw new Error("You are not the owner of this post");
        }
        await Comment.deleteMany({ post: postId });

        return {
            message: "Post deleted successfully"
        };
    }

}


export default new PostService();
