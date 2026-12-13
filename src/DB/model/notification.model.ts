
import mongoose, { Schema, Document } from "mongoose";

export type NotificationType = "follow" | "comment" | "like";

export interface INotification extends Document {
    notification_id: mongoose.Types.ObjectId;
    recipient_id: mongoose.Types.ObjectId;
    sender_id: mongoose.Types.ObjectId;
    type: NotificationType;
    target_id: mongoose.Types.ObjectId;
    is_read: boolean;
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
            enum: ["follow", "comment", "like"],
            required: true
        },
        target_id: {
            type: Schema.Types.ObjectId,
            required: true
        },
        is_read: {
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
notificationSchema.index({ recipient_id: 1, is_read: 1 });

const Notification = mongoose.model<INotification>(
    "Notification",
    notificationSchema
);

export default Notification;
