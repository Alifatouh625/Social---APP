
import mongoose from "mongoose";
import Notification from "../../DB/model/notification.model.js";
import type { CreateNotificationDTO } from "./notification.validation.js";

class NotificationService {
    async createNotification(data: CreateNotificationDTO) {
        const ids = [
            data.recipient_id,
            data.sender_id,
            data.target_id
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
        return await Notification.find({ recipient_id: userId })
            .populate("sender_id", "firstName lastName username profilePicture")
            .sort({ created_at: -1 });
    }

    async markAsRead(userId: string, notificationId: string) {
        if (!mongoose.Types.ObjectId.isValid(notificationId)) {
            throw new Error("Invalid notification ID");
        }

        const notification = await Notification.findOneAndUpdate(
            {
                notification_id: notificationId,
                recipient_id: userId
            },
            { is_read: true },
            { new: true }
        );

        if (!notification) {
            throw new Error("Notification not found");
        }

        return notification;
    }

    async markAllAsRead(userId: string) {
        return await Notification.updateMany(
            { recipient_id: userId, is_read: false },
            { is_read: true }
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
}

export default new NotificationService();
