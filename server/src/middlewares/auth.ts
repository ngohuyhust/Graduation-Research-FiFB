import type { NextFunction, Request, Response } from "express";
import * as jwtService from "../modules/auth/jwt.service";
import * as usersRepository from "../modules/users/users.repository";
import { AppError } from "../utils/errors/AppError";
import codes = require("../utils/errors/errorCodes");

export interface Actor {
  userId: string;
  role: string;
  status: string;
}

export async function authenticate(request: Request) {
  try {
    const [scheme, token] = (request.headers.authorization || "").split(" ");
    if (scheme !== "Bearer" || !token) {
      throw new AppError(codes.UNAUTHENTICATED, "Missing bearer token", 401);
    }
    const payload = jwtService.verifyAccessToken(token);
    const user = await usersRepository.findById(payload.sub);
    if (!user) throw new AppError(codes.UNAUTHENTICATED, "Invalid token subject", 401);
    request.auth = { userId: user.id, role: user.role, status: user.status };
    request.user = user;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(codes.UNAUTHENTICATED, "Invalid or expired token", 401);
  }
  if (request.auth.status !== "active") {
    throw new AppError(codes.FORBIDDEN, "Account is not active", 403);
  }
  if (!request.user.email_verified_at) {
    throw new AppError(codes.FORBIDDEN, "Email verification required", 403);
  }
}

export function checkRole(request: Request, roles: string[]) {
  if (!roles.includes(request.auth.role)) throw new AppError(codes.FORBIDDEN, "Insufficient role", 403);
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  return authenticate(req).then(() => next(), next);
}

export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    checkRole(req, roles);
    next();
  };
}
