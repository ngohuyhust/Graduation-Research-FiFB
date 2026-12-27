import { db, type QueryExecutor } from "../../db/database";
import { env } from "../../config/env";
import { getRedisClient } from "../../redis/client";
import type { StoredSession, StoredToken, SessionPayload, TokenPayload } from "./auth-persistence.types";

const MAX_PASSWORD_RESET_ATTEMPTS = 5;

function secondsUntil(date: Date | string) {
  return Math.max(1, Math.floor((new Date(date).getTime() - Date.now()) / 1000));
}

function isExpired(record: { expires_at: string } | null | undefined) {
  return !record || new Date(record.expires_at).getTime() <= Date.now();
}

function assertMemoryAuthStoreAllowed() {
  if (env.nodeEnv === "production") {
    throw new Error("Persistent Redis auth store is required in production");
  }
}

async function redisSetJson(key: string, value: StoredSession | StoredToken, ttlSeconds: number) {
  const redis = await getRedisClient();
  if (!redis) return false;
  await redis.set(key, JSON.stringify(value), { EX: ttlSeconds });
  return redis;
}

async function redisGetJson<T>(key: string): Promise<T | null> {
  const redis = await getRedisClient();
  if (!redis) return null;
  const raw = await redis.get<string>(key);
  return raw ? JSON.parse(raw) : null;
}

async function redisDelete(key: string) {
  const redis = await getRedisClient();
  if (!redis) return false;
  await redis.del(key);
  return true;
}

const memory = {
  sessions: new Map<string, StoredSession>(),
  userSessions: new Map<string, Set<string>>(),
  emailVerificationTokens: new Map<string, StoredToken>(),
  passwordResetOtps: new Map<string, StoredToken & { attempts: number }>(),
};

export async function createSession(
  _client: QueryExecutor,
  { userId, refreshTokenHash, expiresAt, ipAddress, userAgent }: SessionPayload,
) {
  const record = {
    user_id: userId,
    refresh_token_hash: refreshTokenHash,
    expires_at: expiresAt.toISOString(),
    revoked_at: null,
    ip_address: ipAddress || null,
    user_agent: userAgent || null,
    created_at: new Date().toISOString(),
  };
  const redis = await redisSetJson(`session:${refreshTokenHash}`, record, secondsUntil(expiresAt));
  if (redis) {
    await redis.sAdd(`user_sessions:${userId}`, refreshTokenHash);
    return record;
  }
  assertMemoryAuthStoreAllowed();
  memory.sessions.set(refreshTokenHash, record);
  const hashes = memory.userSessions.get(userId) || new Set();
  hashes.add(refreshTokenHash);
  memory.userSessions.set(userId, hashes);
  return record;
}

export async function findSessionByHash(_client: QueryExecutor, refreshTokenHash: string) {
  let session = await redisGetJson<StoredSession>(`session:${refreshTokenHash}`);
  if (!session) session = memory.sessions.get(refreshTokenHash) || null;
  if (!session || isExpired(session) || session.revoked_at) return null;
  const user = await db.query<{
    id: string;
    role: string;
    status: string;
    email: string;
    email_verified_at: Date | null;
  }>(`SELECT id, role, status, email, email_verified_at FROM app_users WHERE id = $1 AND deleted_at IS NULL`, [
    session.user_id,
  ]);
  if (!user.rows[0]) return null;
  return { ...session, ...user.rows[0], user_id: session.user_id };
}

export async function revokeSessionByHash(_client: QueryExecutor, refreshTokenHash: string) {
  const redis = await getRedisClient();
  if (redis) return (await redis.del(`session:${refreshTokenHash}`)) === 1;
  return memory.sessions.delete(refreshTokenHash);
}

export async function revokeUserSessions(_client: QueryExecutor, userId: string) {
  const redis = await getRedisClient();
  if (redis) {
    const hashes = await redis.sMembers(`user_sessions:${userId}`);
    if (hashes.length) await redis.del(hashes.map((hash: string) => `session:${hash}`));
    await redis.del(`user_sessions:${userId}`);
    return;
  }
  const hashes = memory.userSessions.get(userId) || new Set();
  for (const hash of hashes) memory.sessions.delete(hash);
  memory.userSessions.delete(userId);
}

export async function createVerificationToken(_client: QueryExecutor, { userId, tokenHash, expiresAt }: TokenPayload) {
  const record = { id: tokenHash, user_id: userId, token_hash: tokenHash, expires_at: expiresAt.toISOString() };
  if (await redisSetJson(`email_verification:${tokenHash}`, record, secondsUntil(expiresAt))) return;
  assertMemoryAuthStoreAllowed();
  memory.emailVerificationTokens.set(tokenHash, record);
}

export async function findVerificationToken(_client: QueryExecutor, tokenHash: string) {
  let record = await redisGetJson<StoredToken>(`email_verification:${tokenHash}`);
  if (!record) record = memory.emailVerificationTokens.get(tokenHash) || null;
  return isExpired(record) ? null : record;
}

export async function markVerificationUsed(_client: QueryExecutor, id: string) {
  if (await redisDelete(`email_verification:${id}`)) return;
  memory.emailVerificationTokens.delete(id);
}

// Moi tai khoan chi co mot ma dat lai mat khau; ma moi thay ma cu va dat lai so lan thu.
export async function createPasswordResetOtp(_client: QueryExecutor, { userId, tokenHash, expiresAt }: TokenPayload) {
  const record = { id: userId, user_id: userId, token_hash: tokenHash, expires_at: expiresAt.toISOString() };
  const ttl = secondsUntil(expiresAt);
  const redis = await getRedisClient();
  if (redis) {
    // Bo dem song lau hon ma mot chut de khong bao gio het han truoc ma.
    await redis.set(`password_reset_attempts:${userId}`, "0", { EX: ttl + 60 });
    await redis.set(`password_reset:${userId}`, JSON.stringify(record), { EX: ttl });
    return;
  }
  assertMemoryAuthStoreAllowed();
  memory.passwordResetOtps.set(userId, { ...record, attempts: 0 });
}

// Dem lan thu truoc khi so ma, va chi mot request xoa duoc ma, nen goi dong thoi khong vuot gioi han.
export async function consumePasswordResetOtp(_client: QueryExecutor, userId: string, tokenHash: string) {
  const redis = await getRedisClient();
  if (redis) {
    const record = await redisGetJson<StoredToken>(`password_reset:${userId}`);
    if (!record || isExpired(record)) return false;
    const attempts = Number(await redis.sendCommand(["INCR", `password_reset_attempts:${userId}`]));
    if (attempts > MAX_PASSWORD_RESET_ATTEMPTS || record.token_hash !== tokenHash) return false;
    return (await redis.del(`password_reset:${userId}`)) === 1;
  }
  const record = memory.passwordResetOtps.get(userId);
  if (!record || isExpired(record)) return false;
  record.attempts += 1;
  if (record.attempts > MAX_PASSWORD_RESET_ATTEMPTS || record.token_hash !== tokenHash) return false;
  return memory.passwordResetOtps.delete(userId);
}

export async function cleanupExpiredTokens() {
  for (const [hash, record] of memory.emailVerificationTokens.entries()) {
    if (isExpired(record)) memory.emailVerificationTokens.delete(hash);
  }
  for (const [userId, record] of memory.passwordResetOtps.entries()) {
    if (isExpired(record)) memory.passwordResetOtps.delete(userId);
  }
  for (const [hash, record] of memory.sessions.entries()) {
    if (isExpired(record)) memory.sessions.delete(hash);
  }
}
