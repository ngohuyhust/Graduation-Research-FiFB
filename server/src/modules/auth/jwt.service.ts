import type { TokenUser } from "./auth.types";
const jwt = require("jsonwebtoken");
import { env } from "../../config/env";
export interface AccessTokenPayload {
  sub: string;
  role: string;
  status: string;
  iat: number;
  exp: number;
}
export function signAccessToken(user: TokenUser): string {
  return jwt.sign({ sub: user.id, role: user.role, status: user.status }, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn,
  });
}
export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.jwtAccessSecret);
}
