import * as usersRepository from "../users/users.repository";
import { db } from "../../db/database";
import type { PoolClient } from "pg";
import * as authRepository from "./auth.repository";
import type { RegisterPayload, LoginPayload } from "./auth.validation";
import type { RequestMeta, TokenUser } from "./auth.types";

import * as bcrypt from "bcryptjs";
import * as crypto from "crypto";
import { env } from "../../config/env";
import { AppError } from "../../utils/errors/AppError";
import codes = require("../../utils/errors/errorCodes");
import { logger } from "../../utils/logger";
import { createOpaqueToken, hashToken, addDays, addHours, addMinutes } from "../../utils/tokens";
import * as jwtService from "./jwt.service";
import * as emailDeliveries from "../emailDeliveries/emailDeliveries.repository";

function sanitizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function maskEmail(email = "") {
  const [local = "", domain = ""] = email.split("@");
  const maskedLocal = local.length <= 2 ? `${local.slice(0, 1)}***` : `${local.slice(0, 2)}***${local.slice(-1)}`;
  const [domainName = "", ...domainRest] = domain.split(".");
  const maskedDomain = domainName ? `${domainName.slice(0, 1)}***` : "***";
  return domain ? `${maskedLocal}@${[maskedDomain, ...domainRest].filter(Boolean).join(".")}` : maskedLocal;
}

function loginDebugContext(email: string, user?: TokenUser, passwordMatches?: boolean) {
  return {
    email: maskEmail(email),
    userId: user?.id || null,
    status: user?.status || null,
    verified: user ? Boolean(user.email_verified_at) : null,
    passwordChecked: typeof passwordMatches === "boolean",
  };
}

function logLoginDebug(reason: string, context: Record<string, unknown>) {
  if (!env.authDebugLogin) return;
  logger.warn("Auth login debug", { reason, ...context });
}

function createEmailOtp() {
  return crypto.randomInt(0, 1000000).toString().padStart(6, "0");
}

function hashEmailOtp(email: string, otp: string) {
  return hashToken(`${sanitizeEmail(email)}:${otp}`);
}

async function hashPassword(password: string) {
  return bcrypt.hash(password, env.bcryptRounds);
}

async function createTokenPair(client: PoolClient, user: TokenUser, reqMeta: RequestMeta) {
  const refreshToken = createOpaqueToken();
  const refreshTokenHash = hashToken(refreshToken);
  const expiresAt = addDays(new Date(), env.refreshTokenTtlDays);
  await authRepository.createSession(client, {
    userId: user.id,
    refreshTokenHash,
    expiresAt,
    ipAddress: reqMeta.ipAddress,
    userAgent: reqMeta.userAgent,
  });
  return {
    accessToken: jwtService.signAccessToken(user),
    refreshToken,
    expiresAt,
  };
}

export async function register(payload: RegisterPayload) {
  return db.withTransaction(async (client: PoolClient) => {
    const email = sanitizeEmail(payload.email);
    const existing = await usersRepository.findByEmail(email, client);
    if (existing) throw new AppError(codes.CONFLICT, "Email is already registered", 409);

    const passwordHash = await hashPassword(payload.password);
    const user = await usersRepository
      .createUser(client, { ...payload, email, passwordHash, status: "pending_verification" })
      .catch((error) => {
        // Hai yeu cau dang ky cung email chay dong thoi.
        if (error?.code === "23505") throw new AppError(codes.CONFLICT, "Email is already registered", 409);
        throw error;
      });

    if (payload.role === "trainer") {
      await client.query(`INSERT INTO trainer_profiles (trainer_id) VALUES ($1)`, [user.id]);
    }

    const verificationOtp = createEmailOtp();
    await authRepository.createVerificationToken(client, {
      userId: user.id,
      tokenHash: hashEmailOtp(user.email, verificationOtp),
      expiresAt: addHours(new Date(), env.emailVerificationTtlHours),
    });

    const verifyUrl = `${env.frontendUrl}/verify-email?email=${encodeURIComponent(user.email)}`;
    const verificationEmail = {
      to: user.email,
      subject: "Verify your FiFB account",
      text: `Your FiFB verification code is ${verificationOtp}. Enter it here: ${verifyUrl}`,
      html: `<p>Your FiFB verification code is:</p><p><strong>${verificationOtp}</strong></p><p>Enter it here: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
      templateKey: "email_verification",
      metadata: { userId: user.id },
    };

    // Gui truoc khi commit: email loi thi rollback, khong de lai tai khoan khong the xac minh.
    try {
      await emailDeliveries.sendEmail(null, verificationEmail);
    } catch (error) {
      logger.error("Verification email failed", { error });
      throw new AppError(
        codes.SERVICE_UNAVAILABLE,
        "Could not send the verification email. Please try again later.",
        503,
      );
    }
    return { user };
  });
}

export async function login(payload: LoginPayload, reqMeta: RequestMeta) {
  const email = sanitizeEmail(payload.email);

  try {
    const user = await usersRepository.findByEmail(email);
    if (!user) {
      logLoginDebug("user_not_found", loginDebugContext(email));
      throw new AppError(codes.UNAUTHENTICATED, "Invalid email or password", 401);
    }

    const ok = await bcrypt.compare(payload.password, user.password_hash);
    if (!ok) {
      logLoginDebug("password_mismatch", loginDebugContext(email, user, ok));
      throw new AppError(codes.UNAUTHENTICATED, "Invalid email or password", 401);
    }

    if (user.status !== "active") {
      logLoginDebug("account_not_active", loginDebugContext(email, user, ok));
      throw new AppError(codes.FORBIDDEN, `Account status is ${user.status}`, 403);
    }

    if (!user.email_verified_at) {
      logLoginDebug("email_not_verified", loginDebugContext(email, user, ok));
      throw new AppError(codes.FORBIDDEN, "Email verification required", 403);
    }

    await usersRepository.touchLastLogin(user.id);
    return db.withTransaction(async (client: PoolClient) => createTokenPair(client, user, reqMeta));
  } catch (error) {
    if (!(error instanceof AppError)) {
      logLoginDebug("unexpected_error", {
        email: maskEmail(email),
        message: error instanceof Error ? error.message : String(error),
      });
    }
    throw error;
  }
}

export async function refresh(refreshToken: string, reqMeta: RequestMeta) {
  return db.withTransaction(async (client: PoolClient) => {
    const currentHash = hashToken(refreshToken);
    const session = await authRepository.findSessionByHash(client, currentHash);
    if (!session) throw new AppError(codes.UNAUTHENTICATED, "Invalid refresh token", 401);
    if (session.status !== "active") throw new AppError(codes.FORBIDDEN, "Account is not active", 403);
    if (!session.email_verified_at) throw new AppError(codes.FORBIDDEN, "Email verification required", 403);
    // Chi mot request xoa duoc session; request dong thoi dung cung token bi tu choi.
    const revoked = await authRepository.revokeSessionByHash(client, currentHash);
    if (!revoked) throw new AppError(codes.UNAUTHENTICATED, "Invalid refresh token", 401);
    return createTokenPair(client, { id: session.user_id, role: session.role, status: session.status }, reqMeta);
  });
}

export async function logout(refreshToken: string) {
  return db.withTransaction(async (client: PoolClient) => {
    await authRepository.revokeSessionByHash(client, hashToken(refreshToken));
  });
}

export async function verifyEmail(email: string, otp: string) {
  return db.withTransaction(async (client: PoolClient) => {
    const record = await authRepository.findVerificationToken(client, hashEmailOtp(email, otp));
    if (!record) throw new AppError(codes.BAD_REQUEST, "Invalid or expired verification code", 400);
    await authRepository.markVerificationUsed(client, record.id);
    const user = await usersRepository.markVerified(client, record.user_id);
    if (!user) throw new AppError(codes.BAD_REQUEST, "Invalid or expired verification code", 400);
    return { user };
  });
}

export async function requestPasswordReset(email: string) {
  const user = await usersRepository.findByEmail(sanitizeEmail(email));
  if (!user) return;
  const resetEmail = await db.withTransaction(async (client: PoolClient) => {
    const otp = createEmailOtp();
    await authRepository.createPasswordResetOtp(client, {
      userId: user.id,
      tokenHash: hashEmailOtp(user.email, otp),
      expiresAt: addMinutes(new Date(), env.passwordResetTtlMinutes),
    });
    const note = `It expires in ${env.passwordResetTtlMinutes} minutes. If you did not request this, ignore this email.`;
    return {
      to: user.email,
      subject: "Reset your FiFB password",
      text: `Your FiFB password reset code is ${otp}. ${note}`,
      html: `<p>Your FiFB password reset code is:</p><p><strong>${otp}</strong></p><p>${note}</p>`,
      templateKey: "password_reset",
      metadata: { userId: user.id },
    };
  });
  // Khong bao loi ra ngoai, vi chi email da dang ky moi di toi buoc nay.
  try {
    await emailDeliveries.sendEmail(null, resetEmail);
  } catch (error) {
    logger.error("Password reset email failed", { error });
  }
}

export async function resetPassword(email: string, otp: string, newPassword: string) {
  return db.withTransaction(async (client: PoolClient) => {
    const user = await usersRepository.findByEmail(sanitizeEmail(email), client);
    const valid =
      user && (await authRepository.consumePasswordResetOtp(client, user.id, hashEmailOtp(user.email, otp)));
    if (!valid) throw new AppError(codes.BAD_REQUEST, "Invalid or expired reset code", 400);
    await usersRepository.updatePassword(client, user.id, await hashPassword(newPassword));
    await authRepository.revokeUserSessions(client, user.id);
  });
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  return db.withTransaction(async (client: PoolClient) => {
    const user = await usersRepository.findAuthById(userId, client);
    const ok = user && (await bcrypt.compare(currentPassword, user.password_hash));
    if (!ok) throw new AppError(codes.BAD_REQUEST, "Current password is incorrect", 400);
    await usersRepository.updatePassword(client, userId, await hashPassword(newPassword));
    await authRepository.revokeUserSessions(client, userId);
  });
}
