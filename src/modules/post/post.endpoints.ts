import { Router } from "express";
import postController from "./post.controller.js";
import authMiddleware from "../../middleware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.post("/", postController.createPost);
router.get("/", postController.getAllPosts);
router.get("/:postId", postController.getSinglePost);
router.patch("/:postId", postController.updatePost);
router.delete("/:postId", postController.deletePost);

export default router;