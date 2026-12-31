import {
  listReadings,
  findReading,
  otherReadings,
  updateReading,
  insertReading,
  deleteReading,
} from "./readings.repository.js";
import { fail } from "../../util/response.js";
import { slots, validate } from "../../../../shared/readings.js";
export function readingController(query) {
  async function list(req, res) {
    const page = Number(req.query.page ?? 1),
      limit = Number(req.query.limit ?? 20);
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > 1000000 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    )
      return fail(res, "Invalid page or limit.");
    res.json(
      await listReadings(query, [req.user.id, limit, (page - 1) * limit]),
    );
  }
  async function save(req, res) {
    const { day, slot, value } = req.body;
    const err = validate(req.body);
    if (err) return res.status(400).json(err);
    const owner = req.user.id,
      id = req.params.id;
    if (id && !(await findReading(query, [owner, id])).length)
      return fail(res, "Reading not found.", 404);
    const existing = await otherReadings(query, [owner, day, id || 0]);
    if (existing.length >= 4)
      return res
        .status(409)
        .json({
          field: "day",
          message: "You can add only 4 readings per day.",
        });
    const args = [owner, day, slot, value];
    try {
      const [row] = id
        ? await updateReading(query, [...args, id])
        : await insertReading(query, args);
      if (!row) return fail(res, "Reading not found.", 404);
      res.status(id ? 200 : 201).json(row);
    } catch (e) {
      if (e.code === "23505")
        return res.status(409).json({
          field: "slot",
          message:
            "A reading already exists for " + slots[slot] + " on this date.",
        });
      throw e;
    }
  }

  async function remove(req, res) {
    const rows = await deleteReading(query, [req.user.id, req.params.id]);
    if (!rows.length) return fail(res, "Reading not found.", 404);
    res.sendStatus(204);
  }
  return { list, save, remove };
}
