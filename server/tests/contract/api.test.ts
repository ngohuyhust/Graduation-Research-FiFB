import { checkRoutes } from "./checkRoutes";
import { routes } from "./routes";

checkRoutes(routes.filter(([, path, access]) => !path.startsWith("/auth/") || access !== "public"));
