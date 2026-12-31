import { Router } from "express";
import { authRoutes } from "../auth/auth.routes.js";
import { requireUser } from "../middleware/auth.middleware.js";
import { readingRoutes } from "../modules/readings/readings.routes.js";
import { reportRoutes } from "../modules/reports/reports.routes.js";
export function routes(query) {
  const router = Router();
  router.use(authRoutes(query));
  router.use(requireUser(query));
  router.use("/readings", readingRoutes(query));
  router.use("/reports", reportRoutes(query));
  return router;
}
