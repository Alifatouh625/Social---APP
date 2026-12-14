
import { Router } from "express";

import commentController from "./comment.controller.js";
import authMiddleware from "../../middleware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

// Create comment on a post (send parent_id in body to create a reply)
router.post(
    "/posts/:postId/comments",
    commentController.createComment
);

// Get main comments of a post with their nested replies
router.get(
    "/posts/:postId/comments",
    commentController.getPostComments
);

// Get single comment
router.get(
    "/comments/:commentId",
    commentController.getSingleComment
);

// Get direct replies of a comment
router.get(
    "/comments/:commentId/replies",
    commentController.getCommentReplies
);

// Update comment
router.patch(
    "/comments/:commentId",
    commentController.updateComment
);

// Delete comment and its replies
router.delete(
    "/comments/:commentId",
    commentController.deleteComment
);

export default router;
