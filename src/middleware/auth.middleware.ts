
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const authMiddleware = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        const token = authHeader.split(" ")[1];
        const secret = process.env.JWT_SECRET;

        if (!secret) {
            return res.status(500).json({
                success: false,
                message: "JWT secret is missing"
            });
        }

        const decoded = jwt.verify(token, secret);

        if (typeof decoded === "string" || !decoded.sub) {
            return res.status(401).json({
                success: false,
                message: "Invalid access token"
            });
        }

        req.userId = decoded.sub;
        next();

    } catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired access token"
        });
    }
};

export default authMiddleware;
