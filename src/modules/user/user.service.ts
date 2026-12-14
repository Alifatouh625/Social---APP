
import bcrypt from "bcrypt";

import User from "../../DB/model/user.model.js";
import Follow from "../../DB/model/follow.model.js";

import FollowRequest, {
    FollowRequestStatus
} from "../../DB/model/followRequest.model.js";

import notificationService from "../notification/notification.service.js";
import { redisClient } from "../../common/services/redis.service.js";

import type {
    UpdateProfileDTO,
    ChangePasswordDTO
} from "./user.validation.js";

class UserService {

    // GET MY PROFILE
    async getProfile(userId: string) {

        const user = await User.findById(userId)
            .select("-password -googleId");

        if (!user) {
            throw new Error("User not found");
        }

        const followers = await Follow.countDocuments({
            following: userId
        });

        const following = await Follow.countDocuments({
            follower: userId
        });

        return {
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                username: user.username,
                email: user.email,
                profilePicture: user.profilePicture,
                bio: user.bio,
                isPrivate: user.isPrivate,
                createdAt: user.createdAt,
                followers,
                following
            }
        };
    }

    // UPDATE PROFILE
    async updateProfile(userId: string, data: UpdateProfileDTO) {

        if (data.username) {
            const existingUser = await User.findOne({
                username: data.username,
                _id: { $ne: userId }
            });

            if (existingUser) {
                throw new Error("Username already exists");
            }
        }

        const user = await User.findByIdAndUpdate(
            userId,
            { $set: data },
            {
                new: true,
                runValidators: true
            }
        ).select("-password -googleId");

        if (!user) {
            throw new Error("User not found");
        }

        return {
            message: "Profile updated successfully",
            user
        };
    }

    // UPLOAD PROFILE PICTURE
    async uploadProfilePicture(userId: string, filename: string) {

        const profilePicture = `/uploads/profiles/${filename}`;

        const user = await User.findByIdAndUpdate(
            userId,
            { profilePicture },
            { new: true }
        ).select("-password -googleId");

        if (!user) {
            throw new Error("User not found");
        }

        return {
            message: "Profile picture uploaded successfully",
            profilePicture: user.profilePicture
        };
    }

    // CHANGE PASSWORD
    async changePassword(userId: string, data: ChangePasswordDTO) {

        const user = await User.findById(userId).select("+password");

        if (!user) {
            throw new Error("User not found");
        }

        if (!user.password) {
            throw new Error("Password change is unavailable for this account");
        }

        const isPasswordValid = await bcrypt.compare(
            data.currentPassword,
            user.password
        );

        if (!isPasswordValid) {
            throw new Error("Current password is incorrect");
        }

        user.password = await bcrypt.hash(data.newPassword, 12);

        await user.save();

        // Revoke stored refresh token
        await redisClient.del(`auth:refresh:${userId}`);

        return {
            message: "Password changed successfully. Please login again."
        };
    }

    // SEARCH USERS
    async searchUsers(query: string, userId: string) {

        const users = await User.find({
            _id: { $ne: userId },
            $or: [
                { username: { $regex: query, $options: "i" } },
                { firstName: { $regex: query, $options: "i" } },
                { lastName: { $regex: query, $options: "i" } }
            ]
        })
            .select("firstName lastName username profilePicture bio")
            .limit(20);

        // Follow status of each result for the current user
        const userIds = users.map((user) => user._id);

        const [follows, pendingRequests] = await Promise.all([
            Follow.find({
                follower: userId,
                following: { $in: userIds }
            }).select("following"),
            FollowRequest.find({
                requester: userId,
                recipient: { $in: userIds },
                status: FollowRequestStatus.PENDING
            }).select("recipient")
        ]);

        const followingIds = new Set(
            follows.map((follow) => follow.following.toString())
        );
        const requestedIds = new Set(
            pendingRequests.map((request) => request.recipient.toString())
        );

        return {
            count: users.length,
            users: users.map((user) => ({
                ...user.toObject(),
                isFollowing: followingIds.has(user._id.toString()),
                isRequested: requestedIds.has(user._id.toString())
            }))
        };
    }

    // FOLLOW USER
    async followUser(userId: string, targetId: string) {

        if (userId === targetId) {
            throw new Error("You cannot follow yourself");
        }

        const targetUser = await User.findById(targetId);

        if (!targetUser) {
            throw new Error("User not found");
        }

        const existingFollow = await Follow.findOne({
            follower: userId,
            following: targetId
        });

        if (existingFollow) {
            throw new Error("Already following this user");
        }

        // Public account
        if (!targetUser.isPrivate) {

            await Follow.create({
                follower: userId,
                following: targetId
            });

            await notificationService.createNotification({
                recipient_id: targetId,
                sender_id: userId,
                type: "follow",
                target_id: targetId
            });

            return {
                message: "User followed successfully"
            };
        }

        // Private account
        const existingRequest = await FollowRequest.findOne({
            requester: userId,
            recipient: targetId
        });

        if (existingRequest) {

            if (existingRequest.status === FollowRequestStatus.PENDING) {
                throw new Error("Follow request already sent");
            }

            if (existingRequest.status === FollowRequestStatus.ACCEPTED) {
                throw new Error("Already following this user");
            }

            // Re-send rejected request
            existingRequest.status = FollowRequestStatus.PENDING;

            await existingRequest.save();

        } else {

            await FollowRequest.create({
                requester: userId,
                recipient: targetId
            });
        }

        return {
            message: "Follow request sent successfully"
        };
    }

    // UNFOLLOW USER
    async unfollowUser(userId: string, targetId: string) {

        if (userId === targetId) {
            throw new Error("Invalid user ID");
        }

        const result = await Follow.findOneAndDelete({
            follower: userId,
            following: targetId
        });

        if (!result) {
            throw new Error("You are not following this user");
        }

        return {
            message: "User unfollowed successfully"
        };
    }

    // GET FOLLOW REQUESTS
    async getFollowRequests(userId: string) {

        const requests = await FollowRequest.find({
            recipient: userId,
            status: FollowRequestStatus.PENDING
        })
            .populate(
                "requester",
                "firstName lastName username profilePicture"
            )
            .sort({ createdAt: -1 });

        return {
            count: requests.length,
            requests
        };
    }

    // ACCEPT FOLLOW REQUEST
    async acceptFollowRequest(userId: string, requestId: string) {

        const request = await FollowRequest.findOne({
            _id: requestId,
            recipient: userId,
            status: FollowRequestStatus.PENDING
        });

        if (!request) {
            throw new Error("Pending follow request not found");
        }

        await Follow.updateOne(
            {
                follower: request.requester,
                following: request.recipient
            },
            {
                $setOnInsert: {
                    follower: request.requester,
                    following: request.recipient
                }
            },
            { upsert: true }
        );

        request.status = FollowRequestStatus.ACCEPTED;

        await request.save();

        // Create notification after accepting follow request
        await notificationService.createNotification({
            recipient_id: request.recipient.toString(),
            sender_id: request.requester.toString(),
            type: "follow",
            target_id: request.recipient.toString()
        });

        return {
            message: "Follow request accepted successfully"
        };
    }

    // REJECT FOLLOW REQUEST
    async rejectFollowRequest(userId: string, requestId: string) {

        const request = await FollowRequest.findOneAndUpdate(
            {
                _id: requestId,
                recipient: userId,
                status: FollowRequestStatus.PENDING
            },
            {
                status: FollowRequestStatus.REJECTED
            },
            { new: true }
        );

        if (!request) {
            throw new Error("Pending follow request not found");
        }

        return {
            message: "Follow request rejected successfully"
        };
    }
}

export default new UserService();
