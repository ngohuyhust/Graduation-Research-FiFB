import { Router, type Request } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { requireAuth } from "../../middlewares/auth";
import { authRateLimiter } from "../../middlewares/rateLimiters";
import { AppError } from "../../utils/errors/AppError";
import codes = require("../../utils/errors/errorCodes");
import { sendCreated, sendSuccess, sendNoContent } from "../../utils/responses";
import * as authService from "./auth.service";
import {
  registerSchema,
  loginSchema,
  mobileRefreshSchema,
  verifyEmailSchema,
  requestPasswordResetSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from "./auth.validation";
import { publicUser } from "../users/users.presenter";
import { getRefreshTokenCookie, setRefreshTokenCookie, clearRefreshTokenCookie } from "./refreshCookie";

function meta(req: Request) {
  return { ipAddress: req.ip, userAgent: req.get("user-agent") };
}

export const authRoutes = Router();
export const mobileAuthRoutes = Router();

authRoutes.post(
  "/register",
  authRateLimiter,
  asyncHandler(async (req, res) => {
    const result = await authService.register(registerSchema.parse(req.body));
    sendCreated(res, { user: publicUser(result.user) }, "Registration created. Check email to verify account.");
  }),
);

authRoutes.post(
  "/login",
  authRateLimiter,
  asyncHandler(async (req, res) => {
    const tokens = await authService.login(loginSchema.parse(req.body), meta(req));
    setRefreshTokenCookie(res, tokens.refreshToken, tokens.expiresAt);
    sendSuccess(res, { accessToken: tokens.accessToken, expiresAt: tokens.expiresAt }, "Logged in");
  }),
);

authRoutes.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const refreshToken = getRefreshTokenCookie(req);
    if (!refreshToken) throw new AppError(codes.UNAUTHENTICATED, "Missing refresh token", 401);
    const tokens = await authService.refresh(refreshToken, meta(req));
    setRefreshTokenCookie(res, tokens.refreshToken, tokens.expiresAt);
    sendSuccess(res, { accessToken: tokens.accessToken, expiresAt: tokens.expiresAt }, "Token refreshed");
  }),
);

authRoutes.post(
  "/logout",
  asyncHandler(async (req, res) => {
    const refreshToken = getRefreshTokenCookie(req);
    if (refreshToken) await authService.logout(refreshToken);
    clearRefreshTokenCookie(res);
    sendNoContent(res);
  }),
);

authRoutes.get("/me", requireAuth, (req, res) => {
  sendSuccess(res, { user: publicUser(req.user) });
});

authRoutes.post(
  "/verify-email",
  authRateLimiter,
  asyncHandler(async (req, res) => {
    const { email, otp } = verifyEmailSchema.parse(req.body);
    const result = await authService.verifyEmail(email, otp);
    sendSuccess(res, { user: publicUser(result.user) }, "Email verified");
  }),
);

authRoutes.post(
  "/request-password-reset",
  authRateLimiter,
  asyncHandler(async (req, res) => {
    const { email } = requestPasswordResetSchema.parse(req.body);
    await authService.requestPasswordReset(email);
    sendSuccess(res, null, "If the email exists, a reset code has been sent");
  }),
);

authRoutes.post(
  "/reset-password",
  authRateLimiter,
  asyncHandler(async (req, res) => {
    const { email, otp, newPassword } = resetPasswordSchema.parse(req.body);
    await authService.resetPassword(email, otp, newPassword);
    sendNoContent(res);
  }),
);

authRoutes.post(
  "/change-password",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    await authService.changePassword(req.auth.userId, currentPassword, newPassword);
    sendNoContent(res);
  }),
);

// Native clients store refresh tokens in OS secure storage. Browser clients keep
// using /auth with HTTP-only cookies; these routes never read or issue cookies.
mobileAuthRoutes.post(
  "/login",
  authRateLimiter,
  asyncHandler(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const tokens = await authService.login(loginSchema.parse(req.body), meta(req));
    sendSuccess(res, tokens, "Logged in");
  }),
);

mobileAuthRoutes.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const { refreshToken } = mobileRefreshSchema.parse(req.body);
    const tokens = await authService.refresh(refreshToken, meta(req));
    sendSuccess(res, tokens, "Token refreshed");
  }),
);

mobileAuthRoutes.post(
  "/logout",
  asyncHandler(async (req, res) => {
    const { refreshToken } = mobileRefreshSchema.parse(req.body);
    await authService.logout(refreshToken);
    sendNoContent(res);
  }),
);
