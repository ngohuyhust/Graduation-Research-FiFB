// Chay HTTP server va khoi dong ket noi thoi gian thuc.
import { createApp } from "./app";
import { env } from "./config/env";
import { closePool } from "./db/pool";
import { closeRedis } from "./redis/client";
import { initializeSocket, closeSocket } from "./socket";
import { logger } from "./utils/logger";

async function bootstrap() {
  const app = await createApp();
  const server = app.locals.nest.getHttpServer();
  initializeSocket(server);
  server.listen(env.port, () => {
    logger.info("FiFB backend listening", { port: env.port });
  });

  let closing = false;
  async function shutdown() {
    if (closing) return;
    closing = true;
    server.close(async () => {
      await closeSocket();
      await app.locals.nest.close();
      await closeRedis();
      await closePool();
      process.exit(0);
    });
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

bootstrap().catch((error) => {
  logger.error("Backend startup failed", { error });
  process.exit(1);
});
