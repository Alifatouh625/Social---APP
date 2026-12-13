
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import authRouter from "./modules/auth/auth.endpoints.js";
import userRouter from "./modules/user/user.endpoints.js";
import postRouter from "./modules/post/post.endpoints.js";
import commentRouter from "./modules/comment/comment.endpoints.js";
import notificationRouter from "./modules/notification/notification.endpoints.js";
import path from "path";
const app = express();

// Global Middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(
    "/uploads",
    express.static(path.resolve("uploads"))
);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/posts", postRouter);
app.use("/api/v1", commentRouter);
app.use("/api/v1/notifications", notificationRouter);
// Health Check
app.get("/", (req, res) => {
    res.status(200).json({
        message: "Social App API is Running 🚀",
        status: "success"
    });
});

export default app;
