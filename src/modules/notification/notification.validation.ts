
import { z } from "zod";

export const createNotificationSchema = z.object({
    recipient_id: z.string().min(1),
    sender_id: z.string().min(1),
    type: z.enum(["follow", "comment", "reply", "like"]),
    target_id: z.string().min(1),
    comment_id: z.string().min(1).optional()
});

export const notificationIdSchema = z.object({
    notificationId: z.string().min(1)
});

export type CreateNotificationDTO = z.infer<
    typeof createNotificationSchema
>;
