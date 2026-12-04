
import { Router } from "express";

import commentController from "./comment.controller.js";
import authMiddleware from "../../middleware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

// Create comment on a post
router.post(
    "/posts/:postId/comments",
    commentController.createComment
);

// Get all comments of a post
router.get(
    "/posts/:postId/comments",
    commentController.getPostComments
);

// Get single comment
router.get(
    "/comments/:commentId",
    commentController.getSingleComment
);

// Update comment
router.patch(
    "/comments/:commentId",
    commentController.updateComment
);

// Delete comment
router.delete(
    "/comments/:commentId",
    commentController.deleteComment
);

export default router;
