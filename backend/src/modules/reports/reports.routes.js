import { Router } from "express";
import { fail } from "../../util/response.js";
import { validDay } from "../../../../shared/readings.js";
import { buildReport } from "./reports.service.js";
import { reportRows } from "./reports.repository.js";
export function reportRoutes(query) {
  const router = Router();
  router.get("/", async (req, res) => {
    const { day } = req.query;
    if (!validDay(day)) return fail(res, "Choose a valid date.");
    res.json(buildReport(await reportRows(query, req.user.id, day), day));
  });
  return router;
}
