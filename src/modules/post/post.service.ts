
import mongoose from "mongoose";

import Post from "../../DB/model/post.model.js";
import Follow from "../../DB/model/follow.model.js";
import Like from "../../DB/model/like.model.js";

import notificationService from "../notification/notification.service.js";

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

    // GET MY POSTS
    async getAllPosts(userId: string) {
        const posts = await Post.find({ user: userId })
            .populate("user", "firstName lastName username profilePicture")
            .sort({ createdAt: -1 });

        return {
            count: posts.length,
            posts
        };
    }

    // GET FEED: OWN POSTS + FOLLOWED USERS
    async getFeed(userId: string) {
        const follows = await Follow.find({ follower: userId })
            .select("following");

        const followingIds = follows.map((follow) => follow.following);

        const visibleUserIds = [
            new mongoose.Types.ObjectId(userId),
            ...followingIds
        ];

        const posts = await Post.find({
            user: { $in: visibleUserIds }
        })
            .populate("user", "firstName lastName username profilePicture")
            .sort({ createdAt: -1 });

        const postIds = posts.map((post) => post._id);

        const likes = await Like.aggregate([
            { $match: { post: { $in: postIds } } },
            { $group: { _id: "$post", count: { $sum: 1 } } }
        ]);

        const likesMap = new Map(
            likes.map((item) => [item._id.toString(), item.count])
        );

        const userLikes = await Like.find({
            user: userId,
            post: { $in: postIds }
        }).select("post");

        const likedPostIds = new Set(
            userLikes.map((like) => like.post.toString())
        );

        const feed = posts.map((post) => ({
            ...post.toObject(),
            likesCount: likesMap.get(post._id.toString()) || 0,
            isLiked: likedPostIds.has(post._id.toString())
        }));

        return {
            count: feed.length,
            posts: feed
        };
    }

    // GET SINGLE POST
    async getSinglePost(userId: string, postId: string) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new Error("Invalid post ID");
        }

        const post = await Post.findById(postId)
            .populate("user", "firstName lastName username profilePicture");

        if (!post) {
            throw new Error("Post not found");
        }

        const [likesCount, userLike] = await Promise.all([
            Like.countDocuments({ post: postId }),
            Like.exists({ user: userId, post: postId })
        ]);

        return {
            post: {
                ...post.toObject(),
                likesCount,
                isLiked: Boolean(userLike)
            }
        };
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
            { _id: postId, user: userId },
            { $set: { content: data.content } },
            { new: true, runValidators: true }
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

    // SOFT DELETE POST
    async deletePost(userId: string, postId: string) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new Error("Invalid post ID");
        }

        const post = await Post.findOneAndUpdate(
            { _id: postId, user: userId },
            { $set: { deleted_at: new Date() } }
        );

        if (!post) {
            const exists = await Post.exists({ _id: postId });

            if (!exists) {
                throw new Error("Post not found");
            }

            throw new Error("You are not the owner of this post");
        }

        // The post model hook hides its comments, replies and notifications

        return {
            message: "Post deleted successfully"
        };
    }

    // LIKE POST
    async likePost(userId: string, postId: string) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new Error("Invalid post ID");
        }

        const post = await Post.findById(postId);

        if (!post) {
            throw new Error("Post not found");
        }

        const existingLike = await Like.findOne({
            user: userId,
            post: postId
        });

        if (existingLike) {
            throw new Error("You already liked this post");
        }

        await Like.create({
            user: userId,
            post: postId
        });

        if (post.user.toString() !== userId) {
            await notificationService.createNotification({
                recipient_id: post.user.toString(),
                sender_id: userId,
                type: "like",
                target_id: postId
            });
        }

        return {
            message: "Post liked successfully",
            likesCount: await Like.countDocuments({ post: postId })
        };
    }

    // UNLIKE POST
    async unlikePost(userId: string, postId: string) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new Error("Invalid post ID");
        }

        const postExists = await Post.exists({ _id: postId });

        if (!postExists) {
            throw new Error("Post not found");
        }

        const result = await Like.findOneAndDelete({
            user: userId,
            post: postId
        });

        if (!result) {
            throw new Error("You have not liked this post");
        }

        return {
            message: "Post unliked successfully",
            likesCount: await Like.countDocuments({ post: postId })
        };
    }

    // GET POST LIKES COUNT
    async getPostLikes(postId: string) {
        if (!mongoose.Types.ObjectId.isValid(postId)) {
            throw new Error("Invalid post ID");
        }

        const exists = await Post.exists({ _id: postId });

        if (!exists) {
            throw new Error("Post not found");
        }

        return {
            postId,
            likesCount: await Like.countDocuments({ post: postId })
        };
    }
}

export default new PostService();
