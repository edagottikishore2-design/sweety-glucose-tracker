import express from "express";
import cookieParser from "cookie-parser";
import { fileURLToPath } from "node:url";
import { fail } from "./util/response.js";
import { handleError } from "./middleware/error.middleware.js";
import { routes } from "./routes/index.js";
const client = fileURLToPath(new URL("../../frontend/dist/", import.meta.url));
export function createApp(db) {
  const app = express();
  const query = async (sql, args) => (await db.query(sql, args)).rows;
  app.use(express.static(client), express.json(), cookieParser());
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      ["POST", "PUT"].includes(req.method) &&
      (!req.is("application/json") || !req.body || Array.isArray(req.body))
    )
      return fail(res, "Expected a JSON object.");
    next();
  });
  // Both clients and direct API callers use the same handlers.
  const api = routes(query);
  app.use("/api", api);
  app.use(api);
  app.use(handleError);
  return app;
}
