import type { Actor } from "../middlewares/auth";
import type { UserRow } from "../modules/users/users.types";

declare global {
  namespace Express {
    interface Request {
      auth: Actor;
      user: UserRow;
      requestId?: string;
    }
  }
}
