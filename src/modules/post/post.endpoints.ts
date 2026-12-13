
import { Router } from "express";
import postController from "./post.controller.js";
import authMiddleware from "../../middleware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.post("/", postController.createPost);
router.get("/", postController.getAllPosts);

// Feed must be before /:postId
router.get("/feed", postController.getFeed);

// Like routes
router.post("/:postId/like", postController.likePost);
router.delete("/:postId/like", postController.unlikePost);
router.get("/:postId/likes", postController.getPostLikes);

// Post CRUD
router.get("/:postId", postController.getSinglePost);
router.patch("/:postId", postController.updatePost);
router.delete("/:postId", postController.deletePost);

export default router;
