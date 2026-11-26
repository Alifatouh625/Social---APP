
import { Router } from "express";

import userController from "./user.controller.js";
import authMiddleware from "../../middleware/auth.middleware.js";
import upload from "../../middleware/upload.middleware.js";

const router = Router();

router.use(authMiddleware);

// Profile
router.get("/me", (req, res, next) => {
    userController.getProfile(req, res).catch(next);
});

router.patch("/me", (req, res, next) => {
    userController.updateProfile(req, res).catch(next);
});

// Profile picture
router.patch("/me/profile-picture", upload.single("profilePicture"), (req, res, next) => {
    userController.uploadProfilePicture(req, res).catch(next);
});

// Password
router.patch("/me/change-password", (req, res, next) => {
    userController.changePassword(req, res).catch(next);
});

// Search
router.get("/search", (req, res, next) => {
    userController.searchUsers(req, res).catch(next);
});

// Follow requests
router.get("/follow-requests", (req, res, next) => {
    userController.getFollowRequests(req, res).catch(next);
});

router.patch("/follow-requests/:requestId/accept", (req, res, next) => {
    userController.acceptFollowRequest(req, res).catch(next);
});

router.patch("/follow-requests/:requestId/reject", (req, res, next) => {
    userController.rejectFollowRequest(req, res).catch(next);
});

// Follow / Unfollow
router.post("/:userId/follow", (req, res, next) => {
    userController.followUser(req, res).catch(next);
});

router.delete("/:userId/follow", (req, res, next) => {
    userController.unfollowUser(req, res).catch(next);
});

export default router;
