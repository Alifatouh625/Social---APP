
import { Router } from "express";
import notificationController from "./notification.controller.js";
import authMiddleware from "../../middleware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.get("/", notificationController.getNotifications);
router.get("/unseen-count", notificationController.getUnseenCount);
router.patch("/seen-all", notificationController.markAllAsSeen);
router.patch("/:notificationId/seen", notificationController.markAsSeen);
router.delete("/:notificationId", notificationController.deleteNotification);

export default router;
