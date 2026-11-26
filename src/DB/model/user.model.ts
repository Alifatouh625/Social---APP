
import mongoose, { Document, Schema } from "mongoose";

export enum AuthProvider {
    LOCAL = "local",
    GOOGLE = "google"
}

export enum UserRole {
    USER = "user",
    ADMIN = "admin"
}

export interface IUser extends Document {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    password?: string;
    googleId?: string;
    provider: AuthProvider;
    profilePicture?: string;
    bio?: string;
    isVerified: boolean;
    isPrivate: boolean;
    role: UserRole;
    createdAt: Date;
    updatedAt: Date;
}

const userSchema = new Schema<IUser>(
    {
        firstName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 30
        },

        lastName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 30
        },

        username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            minlength: 3,
            maxlength: 30
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            select: false
        },

        googleId: {
            type: String,
            unique: true,
            sparse: true
        },

        provider: {
            type: String,
            enum: Object.values(AuthProvider),
            default: AuthProvider.LOCAL
        },

        profilePicture: {
            type: String,
            default: ""
        },

        bio: {
            type: String,
            maxlength: 160,
            default: ""
        },

        isVerified: {
            type: Boolean,
            default: false
        },

        isPrivate: {
            type: Boolean,
            default: false
        },

        role: {
            type: String,
            enum: Object.values(UserRole),
            default: UserRole.USER
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

const User = mongoose.model<IUser>("User", userSchema);

export default User;
