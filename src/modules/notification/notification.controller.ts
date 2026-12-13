
import { Request, Response } from "express";
import notificationService from "./notification.service.js";
import { notificationIdSchema } from "./notification.validation.js";

class NotificationController {
    async getNotifications(req: Request, res: Response) {
        try {
            const notifications =
                await notificationService.getNotifications(req.userId!);

            return res.status(200).json({
                status: "success",
                count: notifications.length,
                data: notifications
            });
        } catch (error: any) {
            return res.status(500).json({
                status: "error",
                message: error.message
            });
        }
    }

    async markAsRead(req: Request, res: Response) {
        try {
            const validation = notificationIdSchema.safeParse(req.params);

            if (!validation.success) {
                return res.status(400).json({
                    status: "error",
                    errors: validation.error.flatten()
                });
            }

            const notification = await notificationService.markAsRead(
                req.userId!,
                validation.data.notificationId
            );

            return res.status(200).json({
                status: "success",
                message: "Notification marked as read",
                data: notification
            });
        } catch (error: any) {
            return res.status(error.message === "Notification not found" ? 404 : 400).json({
                status: "error",
                message: error.message
            });
        }
    }

    async markAllAsRead(req: Request, res: Response) {
        try {
            const result = await notificationService.markAllAsRead(req.userId!);

            return res.status(200).json({
                status: "success",
                message: "All notifications marked as read",
                modifiedCount: result.modifiedCount
            });
        } catch (error: any) {
            return res.status(500).json({
                status: "error",
                message: error.message
            });
        }
    }

    async deleteNotification(req: Request, res: Response) {
        try {
            const validation = notificationIdSchema.safeParse(req.params);

            if (!validation.success) {
                return res.status(400).json({
                    status: "error",
                    errors: validation.error.flatten()
                });
            }

            await notificationService.deleteNotification(
                req.userId!,
                validation.data.notificationId
            );

            return res.status(200).json({
                status: "success",
                message: "Notification deleted successfully"
            });
        } catch (error: any) {
            return res.status(error.message === "Notification not found" ? 404 : 400).json({
                status: "error",
                message: error.message
            });
        }
    }
}

export default new NotificationController();
