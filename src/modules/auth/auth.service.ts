
import bcrypt from "bcrypt";
import { randomInt } from "crypto";
import nodemailer from "nodemailer";
import jwt from "jsonwebtoken";

import User from "../../DB/model/user.model.js";
import { redisClient } from "../../common/services/redis.service.js";
import type { RegisterDTO, LoginDTO } from "./auth.validation.js";

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});

const OTP_TTL = 300;
const OTP_COOLDOWN = 60;
const MAX_OTP_ATTEMPTS = 5;

class AuthService {

    // REGISTER
    async register(data: RegisterDTO) {

        const { email, username, password } = data;

        const existingUser = await User.findOne({
            $or: [{ email }, { username }]
        });

        if (existingUser) {
            if (existingUser.email === email) {
                throw new Error("Email already exists");
            }

            throw new Error("Username already exists");
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            firstName: data.firstName,
            lastName: data.lastName,
            username,
            email,
            password: hashedPassword
        });

        const otp = randomInt(100000, 1000000).toString();

        const otpKey = `verify:otp:${user._id}`;
        const cooldownKey = `verify:cooldown:${user._id}`;

        try {
            await redisClient.setEx(otpKey, OTP_TTL, otp);

            await redisClient.setEx(
                cooldownKey,
                OTP_COOLDOWN,
                "1"
            );

            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: "Social App - Email Verification",
                html: `
                    <h2>Welcome to Social App!</h2>
                    <p>Your verification code is:</p>
                    <h1>${otp}</h1>
                    <p>This code expires in 5 minutes.</p>
                `
            });

        } catch (error) {
            await redisClient.del(otpKey);
            await redisClient.del(cooldownKey);
            await User.findByIdAndDelete(user._id);

            throw error;
        }

        return {
            message: "Registration successful. Please verify your email.",
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                username: user.username,
                email: user.email,
                isVerified: user.isVerified
            }
        };
    }

    // VERIFY EMAIL
    async verifyEmail(email: string, otp: string) {

        const user = await User.findOne({ email });

        if (!user) {
            throw new Error("User not found");
        }

        if (user.isVerified) {
            throw new Error("Email already verified");
        }

        const otpKey = `verify:otp:${user._id}`;
        const attemptsKey = `verify:attempts:${user._id}`;

        const storedOTP = await redisClient.get(otpKey);

        if (!storedOTP) {
            throw new Error("OTP expired or invalid");
        }

        const attempts = await redisClient.incr(attemptsKey);

        if (attempts === 1) {
            await redisClient.expire(attemptsKey, OTP_TTL);
        }

        if (attempts > MAX_OTP_ATTEMPTS) {
            await redisClient.del(otpKey);
            throw new Error("Maximum OTP attempts exceeded");
        }

        if (storedOTP !== otp) {
            throw new Error("Invalid OTP");
        }

        user.isVerified = true;
        await user.save();

        await redisClient.del(otpKey);
        await redisClient.del(attemptsKey);
        await redisClient.del(`verify:cooldown:${user._id}`);

        return {
            message: "Email verified successfully",
            isVerified: true
        };
    }

    // RESEND OTP
    async resendOTP(email: string) {

        const user = await User.findOne({ email });

        if (!user) {
            throw new Error("User not found");
        }

        if (user.isVerified) {
            throw new Error("Email already verified");
        }

        const cooldownKey = `verify:cooldown:${user._id}`;
        const otpKey = `verify:otp:${user._id}`;
        const attemptsKey = `verify:attempts:${user._id}`;

        const cooldown = await redisClient.exists(cooldownKey);

        if (cooldown) {
            throw new Error("Please wait before requesting another OTP");
        }

        const otp = randomInt(100000, 1000000).toString();

        await redisClient.setEx(otpKey, OTP_TTL, otp);

        await redisClient.setEx(
            cooldownKey,
            OTP_COOLDOWN,
            "1"
        );

        await redisClient.del(attemptsKey);

        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: "Social App - New Verification Code",
                html: `
                    <h2>Email Verification</h2>
                    <p>Your new verification code:</p>
                    <h1>${otp}</h1>
                    <p>This code expires in 5 minutes.</p>
                `
            });

        } catch (error) {
            await redisClient.del(otpKey);
            await redisClient.del(cooldownKey);
            throw error;
        }

        return {
            message: "Verification OTP sent successfully"
        };
    }

    // LOGIN
    async login(data: LoginDTO) {

        const { email, password } = data;

        const user = await User.findOne({ email }).select("+password");

        if (!user) {
            throw new Error("Invalid email or password");
        }

        if (!user.isVerified) {
            throw new Error("Please verify your email first");
        }

        if (!user.password) {
            throw new Error("Invalid email or password");
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            throw new Error("Invalid email or password");
        }

        const accessSecret = process.env.JWT_SECRET;
        const refreshSecret = process.env.JWT_REFRESH_SECRET;

        if (!accessSecret || !refreshSecret) {
            throw new Error("JWT secrets are missing");
        }

        const accessToken = jwt.sign(
            { sub: user._id.toString() },
            accessSecret,
            { expiresIn: "15m" }
        );

        const refreshToken = jwt.sign(
            { sub: user._id.toString() },
            refreshSecret,
            { expiresIn: "7d" }
        );

        await redisClient.setEx(
            `auth:refresh:${user._id}`,
            7 * 24 * 60 * 60,
            refreshToken
        );

        return {
            message: "Login successful",
            tokens: {
                accessToken,
                refreshToken
            },
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                username: user.username,
                email: user.email,
                profilePicture: user.profilePicture,
                isVerified: user.isVerified
            }
        };
    }

    // REFRESH TOKEN
    async refreshToken(token: string) {

        const refreshSecret = process.env.JWT_REFRESH_SECRET;
        const accessSecret = process.env.JWT_SECRET;

        if (!refreshSecret || !accessSecret) {
            throw new Error("JWT secrets are missing");
        }

        let decoded;

        try {
            decoded = jwt.verify(token, refreshSecret);
        } catch {
            throw new Error("Invalid or expired refresh token");
        }

        if (typeof decoded === "string" || !decoded.sub) {
            throw new Error("Invalid refresh token");
        }

        const userId = decoded.sub;
        const refreshKey = `auth:refresh:${userId}`;

        const storedToken = await redisClient.get(refreshKey);

        if (!storedToken || storedToken !== token) {
            throw new Error("Refresh token revoked or invalid");
        }

        const user = await User.findById(userId);

        if (!user || !user.isVerified) {
            await redisClient.del(refreshKey);
            throw new Error("User not found or not verified");
        }

        // Generate new tokens
        const newAccessToken = jwt.sign(
            { sub: user._id.toString() },
            accessSecret,
            { expiresIn: "15m" }
        );

        const newRefreshToken = jwt.sign(
            { sub: user._id.toString() },
            refreshSecret,
            { expiresIn: "7d" }
        );

        // Replace old refresh token in Redis
        await redisClient.setEx(
            refreshKey,
            7 * 24 * 60 * 60,
            newRefreshToken
        );

        return {
            message: "Tokens refreshed successfully",
            tokens: {
                accessToken: newAccessToken,
                refreshToken: newRefreshToken
            }
        };
    }

    // LOGOUT
    async logout(token: string) {

        const refreshSecret = process.env.JWT_REFRESH_SECRET;

        if (!refreshSecret) {
            throw new Error("JWT refresh secret is missing");
        }

        let decoded;

        try {
            decoded = jwt.verify(token, refreshSecret);
        } catch {
            throw new Error("Invalid or expired refresh token");
        }

        if (typeof decoded === "string" || !decoded.sub) {
            throw new Error("Invalid refresh token");
        }

        const refreshKey = `auth:refresh:${decoded.sub}`;
        const storedToken = await redisClient.get(refreshKey);

        if (!storedToken || storedToken !== token) {
            throw new Error("Refresh token revoked or invalid");
        }

        await redisClient.del(refreshKey);

        return {
            message: "Logout successful"
        };
    }

}

export default new AuthService();
