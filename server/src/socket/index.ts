// Khoi tao Socket.IO va gan cac handler realtime.
import { Server, type Socket } from "socket.io";
import type { Server as HttpServer } from "http";
import * as usersRepository from "../modules/users/users.repository";
import * as jwtService from "../modules/auth/jwt.service";
import { env } from "../config/env";

type AuthenticatedSocket = Socket & { user: { id: string; role: string; status: string } };
let io: Server | null = null;

export function initializeSocket(httpServer: HttpServer) {
  if (!env.socketIoEnabled) return null;
  io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigin,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication required"));
      const payload = jwtService.verifyAccessToken(token);
      const user = await usersRepository.findById(payload.sub);
      if (!user) return next(new Error("Invalid token subject"));
      if (user.status !== "active") return next(new Error("Account is not active"));
      if (!user.email_verified_at) return next(new Error("Email verification required"));
      (socket as AuthenticatedSocket).user = { id: user.id, role: user.role, status: user.status };
      return next();
    } catch {
      return next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${(socket as AuthenticatedSocket).user.id}`);
  });
  return io;
}

export function getIO() {
  return io || null;
}

export async function closeSocket() {
  if (io) {
    await io.close();
    io = null;
  }
}
