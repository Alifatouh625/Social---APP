
import { Request, Response } from "express";
import notificationService from "./notification.service.js";
import { notificationIdSchema } from "./notification.validation.js";

class NotificationController {
    async getNotifications(req: Request, res: Response) {
        try {
            const { notifications, unseenCount } =
                await notificationService.getNotifications(req.userId!);

            return res.status(200).json({
                status: "success",
                count: notifications.length,
                unseenCount,
                data: notifications
            });
        } catch (error: any) {
            return res.status(500).json({
                status: "error",
                message: error.message
            });
        }
    }

    async getUnseenCount(req: Request, res: Response) {
        try {
            const unseenCount =
                await notificationService.getUnseenCount(req.userId!);

            return res.status(200).json({
                status: "success",
                unseenCount
            });
        } catch (error: any) {
            return res.status(500).json({
                status: "error",
                message: error.message
            });
        }
    }

    async markAsSeen(req: Request, res: Response) {
        try {
            const validation = notificationIdSchema.safeParse(req.params);

            if (!validation.success) {
                return res.status(400).json({
                    status: "error",
                    errors: validation.error.flatten()
                });
            }

            const notification = await notificationService.markAsSeen(
                req.userId!,
                validation.data.notificationId
            );

            return res.status(200).json({
                status: "success",
                message: "Notification marked as seen",
                data: notification
            });
        } catch (error: any) {
            return res.status(error.message === "Notification not found" ? 404 : 400).json({
                status: "error",
                message: error.message
            });
        }
    }

    async markAllAsSeen(req: Request, res: Response) {
        try {
            const result = await notificationService.markAllAsSeen(req.userId!);

            return res.status(200).json({
                status: "success",
                message: "All notifications marked as seen",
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
