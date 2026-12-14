
import mongoose from "mongoose";
import Notification from "../../DB/model/notification.model.js";
import type { CreateNotificationDTO } from "./notification.validation.js";

class NotificationService {
    async createNotification(data: CreateNotificationDTO) {
        const ids = [
            data.recipient_id,
            data.sender_id,
            data.target_id,
            ...(data.comment_id ? [data.comment_id] : [])
        ];

        if (ids.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
            throw new Error("Invalid notification ID");
        }

        if (data.recipient_id === data.sender_id) {
            throw new Error("Cannot notify yourself");
        }

        return await Notification.create(data);
    }

    async getNotifications(userId: string) {
        const [notifications, unseenCount] = await Promise.all([
            Notification.find({ recipient_id: userId })
                .populate("sender_id", "firstName lastName username profilePicture")
                .sort({ created_at: -1 }),
            this.getUnseenCount(userId)
        ]);

        return { notifications, unseenCount };
    }

    // $ne: true also counts old notifications saved before is_seen existed
    async getUnseenCount(userId: string) {
        return await Notification.countDocuments({
            recipient_id: userId,
            is_seen: { $ne: true }
        });
    }

    async markAsSeen(userId: string, notificationId: string) {
        if (!mongoose.Types.ObjectId.isValid(notificationId)) {
            throw new Error("Invalid notification ID");
        }

        const notification = await Notification.findOneAndUpdate(
            {
                notification_id: notificationId,
                recipient_id: userId
            },
            { is_seen: true },
            { new: true }
        );

        if (!notification) {
            throw new Error("Notification not found");
        }

        return notification;
    }

    async markAllAsSeen(userId: string) {
        return await Notification.updateMany(
            { recipient_id: userId, is_seen: { $ne: true } },
            { is_seen: true }
        );
    }

    async deleteNotification(userId: string, notificationId: string) {
        if (!mongoose.Types.ObjectId.isValid(notificationId)) {
            throw new Error("Invalid notification ID");
        }

        const notification = await Notification.findOneAndDelete({
            notification_id: notificationId,
            recipient_id: userId
        });

        if (!notification) {
            throw new Error("Notification not found");
        }

        return notification;
    }

    // Auto-delete when the original comments/replies are deleted
    async deleteByComments(commentIds: mongoose.Types.ObjectId[]) {
        return await Notification.deleteMany({
            comment_id: { $in: commentIds }
        });
    }

    // Auto-delete comment/reply notifications when the whole post is deleted
    async deleteCommentNotificationsByPost(postId: string) {
        return await Notification.deleteMany({
            target_id: postId,
            type: { $in: ["comment", "reply"] }
        });
    }
}

export default new NotificationService();
