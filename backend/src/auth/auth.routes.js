import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireUser } from "../middleware/auth.middleware.js";
import { authenticate, logout } from "./auth.controller.js";
export function authRoutes(query) {
  const router = Router();
  router.post(
    ["/login", "/register"],
    rateLimit({
      windowMs: 600000,
      limit: 30,
      message: { message: "Too many attempts. Try again in ten minutes." },
    }),
    authenticate(query),
  );
  router.get("/me", requireUser(query), (req, res) =>
    res.json({ name: req.user.name }),
  );
  router.post("/logout", requireUser(query), logout(query));
  return router;
}
