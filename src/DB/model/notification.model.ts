
import mongoose, { Schema, Document } from "mongoose";
import {
    softDeletePlugin,
    type ISoftDelete
} from "../plugins/softDelete.plugin.js";

export type NotificationType = "follow" | "comment" | "reply" | "like";

export interface INotification extends Document, ISoftDelete {
    notification_id: mongoose.Types.ObjectId;
    recipient_id: mongoose.Types.ObjectId;
    sender_id: mongoose.Types.ObjectId;
    type: NotificationType;
    target_id: mongoose.Types.ObjectId;
    comment_id: mongoose.Types.ObjectId | null;
    is_seen: boolean;
    created_at: Date;
}

const notificationSchema = new Schema<INotification>(
    {
        notification_id: {
            type: Schema.Types.ObjectId,
            default: () => new mongoose.Types.ObjectId(),
            unique: true
        },
        recipient_id: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        sender_id: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        type: {
            type: String,
            enum: ["follow", "comment", "reply", "like"],
            required: true
        },
        target_id: {
            type: Schema.Types.ObjectId,
            required: true
        },
        // The comment/reply that triggered the notification
        comment_id: {
            type: Schema.Types.ObjectId,
            ref: "Comment",
            default: null
        },
        is_seen: {
            type: Boolean,
            default: false
        },
        created_at: {
            type: Date,
            default: Date.now
        }
    },
    {
        versionKey: false
    }
);

notificationSchema.index({ recipient_id: 1, created_at: -1 });
notificationSchema.index({ recipient_id: 1, is_seen: 1 });
notificationSchema.index({ comment_id: 1 });
notificationSchema.index({ target_id: 1 });

notificationSchema.plugin(softDeletePlugin);

const Notification = mongoose.model<INotification>(
    "Notification",
    notificationSchema
);

export default Notification;
