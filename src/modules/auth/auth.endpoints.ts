
import { Router } from "express";
import authController from "./auth.controller.js";

const router = Router();

router.post("/register", (req, res, next) => {
    authController.register(req, res).catch(next);
});

router.post("/verify-email", (req, res, next) => {
    authController.verifyEmail(req, res).catch(next);
});

router.post("/resend-otp", (req, res, next) => {
    authController.resendOTP(req, res).catch(next);
});

router.post("/login", (req, res, next) => {
    authController.login(req, res).catch(next);
});
router.post("/refresh-token", (req, res, next) => {
    authController.refreshToken(req, res).catch(next);
});

router.post("/logout", (req, res, next) => {
    authController.logout(req, res).catch(next);
});
export default router;
