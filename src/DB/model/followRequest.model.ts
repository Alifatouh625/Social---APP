
import mongoose, { Schema, Document } from "mongoose";

export enum FollowRequestStatus {
    PENDING = "pending",
    ACCEPTED = "accepted",
    REJECTED = "rejected"
}

export interface IFollowRequest extends Document {
    requester: mongoose.Types.ObjectId;
    recipient: mongoose.Types.ObjectId;
    status: FollowRequestStatus;
    createdAt: Date;
    updatedAt: Date;
}

const followRequestSchema = new Schema<IFollowRequest>(
    {
        requester: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        recipient: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        status: {
            type: String,
            enum: Object.values(FollowRequestStatus),
            default: FollowRequestStatus.PENDING
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

followRequestSchema.index(
    { requester: 1, recipient: 1 },
    { unique: true }
);

const FollowRequest = mongoose.model<IFollowRequest>(
    "FollowRequest",
    followRequestSchema
);

export default FollowRequest;
