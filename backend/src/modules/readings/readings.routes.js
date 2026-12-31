import { Router } from "express";
import { fail } from "../../util/response.js";
import { readingController } from "./readings.controller.js";
export function readingRoutes(query) {
  const router = Router();
  const { list, save, remove } = readingController(query);
  router.param("id", (req, res, next, id) =>
    /^[1-9]\d{0,9}$/.test(id) && +id <= 2147483647
      ? next()
      : fail(res, "Invalid ID."),
  );

  router.get("/", list);
  router.post("/", save);
  router.put("/:id", save);
  router.delete("/:id", remove);
  return router;
}
