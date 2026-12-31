import express from "express";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import { slots, validate, validDay } from "./shared.js";

const digest = (s) => createHash("sha256").update(s).digest("hex");
const fail = (res, message, status = 400) =>
  res.status(status).json({ message });
const cookie = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
};
export function createApp(db) {
  const app = express();
  const query = async (sql, args) => (await db.query(sql, args)).rows;
  app.use(express.static("dist"), express.json(), cookieParser());
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      ["POST", "PUT"].includes(req.method) &&
      (!req.is("application/json") || !req.body || Array.isArray(req.body))
    )
      return fail(res, "Expected a JSON object.");
    next();
  });
  app.post(
    ["/login", "/register"],
    rateLimit({
      windowMs: 600000,
      limit: 30,
      message: { message: "Too many attempts. Try again in ten minutes." },
    }),
    async (req, res) => {
      const { name, password } = req.body;
      const email =
        typeof req.body.email === "string"
          ? req.body.email.trim().toLowerCase()
          : "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
        return fail(res, "Enter a valid email address.");
      if (
        typeof password !== "string" ||
        password.length < 8 ||
        Buffer.byteLength(password) > 72
      )
        return fail(
          res,
          "Use at least 8 characters and at most 72 bytes for your password.",
        );
      let user;
      if (req.path === "/register") {
        if (typeof name !== "string" || !name.trim() || name.length > 80)
          return fail(res, "Enter a name up to 80 characters.");
        [user] = await query(
          "INSERT INTO users(name,email,hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id,name",
          [name.trim(), email, await bcrypt.hash(password, 12)],
        );
        if (!user) return fail(res, "Email already registered.", 409);
      } else {
        [user] = await query("SELECT * FROM users WHERE email=$1", [email]);
        if (!user || !(await bcrypt.compare(password, user.hash)))
          return fail(res, "Incorrect email or password.", 401);
      }
      const token = randomBytes(32).toString("hex");
      await query("INSERT INTO sessions(digest,owner_id) VALUES($1,$2)", [
        digest(token),
        user.id,
      ]);
      res
        .cookie("sid", token, { ...cookie, maxAge: 604800000 })
        .json({ name: user.name });
    },
  );
  app.use(async (req, res, next) => {
    const key = digest(String(req.cookies.sid || ""));
    const [user] = await query(
      "SELECT id,name FROM users JOIN sessions ON owner_id=id WHERE digest=$1 AND expires>now()",
      [key],
    );
    if (!user) return fail(res, "Please sign in.", 401);
    req.user = user;
    req.key = key;
    next();
  });
  app.get("/me", (req, res) => res.json({ name: req.user.name }));
  app.post("/logout", async (req, res) => {
    await query("DELETE FROM sessions WHERE digest=$1", [req.key]);
    res.clearCookie("sid", cookie).sendStatus(204);
  });
  app.get("/readings", async (req, res) => {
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
      await query(
        "SELECT id,day::text,slot,value FROM readings WHERE owner_id=$1 ORDER BY day DESC,slot LIMIT $2 OFFSET $3",
        [req.user.id, limit, (page - 1) * limit],
      ),
    );
  });
  async function save(req, res) {
    const { day, slot, value } = req.body;
    const err = validate(req.body);
    if (err) return fail(res, err);
    const owner = req.user.id,
      id = req.params.id;
    if (
      id &&
      !(
        await query("SELECT id FROM readings WHERE owner_id=$1 AND id=$2", [
          owner,
          id,
        ])
      ).length
    )
      return fail(res, "Reading not found.", 404);
    const existing = await query(
      "SELECT id FROM readings WHERE owner_id=$1 AND day=$2 AND id<>$3",
      [owner, day, id || 0],
    );
    if (existing.length >= 4)
      return fail(res, "You can add only 4 readings per day.", 409);
    const args = [owner, day, slot, value];
    try {
      const [row] = id
        ? await query(
            "UPDATE readings SET day=$2,slot=$3,value=$4 WHERE owner_id=$1 AND id=$5 RETURNING id",
            [...args, id],
          )
        : await query(
            "INSERT INTO readings(owner_id,day,slot,value) VALUES($1,$2,$3,$4) RETURNING id",
            args,
          );
      if (!row) return fail(res, "Reading not found.", 404);
      res.status(id ? 200 : 201).json(row);
    } catch (e) {
      if (e.code === "23505")
        return fail(
          res,
          "A reading already exists for " + slots[slot] + " on this date.",
          409,
        );
      throw e;
    }
  }
  app.param("id", (req, res, next, id) =>
    /^[1-9]\d{0,9}$/.test(id) && +id <= 2147483647
      ? next()
      : fail(res, "Invalid ID."),
  );
  app.post("/readings", save);
  app.put("/readings/:id", save);
  app.delete("/readings/:id", async (req, res) => {
    const rows = await query(
      "DELETE FROM readings WHERE owner_id=$1 AND id=$2 RETURNING id",
      [req.user.id, req.params.id],
    );
    if (!rows.length) return fail(res, "Reading not found.", 404);
    res.sendStatus(204);
  });
  app.get("/reports", async (req, res) => {
    const { day } = req.query;
    if (!validDay(day)) return fail(res, "Choose a valid date.");
    const rows = await query(
      `SELECT id,day::text AS day,slot,value FROM readings
 WHERE owner_id=$1 AND day BETWEEN (date_trunc('month',$2::date::timestamp)-interval '1 month')::date AND $2::date
 ORDER BY readings.day,slot`,
      [req.user.id, day],
    );
    const start = day.slice(0, 8) + "01";
    const daily = rows.filter((r) => r.day === day);
    const month = rows.filter((r) => r.day >= start);
    res.json({
      daily: stats(daily),
      mtd: stats(month),
      previous: stats(rows.filter((r) => r.day < start)),
      readings: daily,
      trend: [...new Set(month.map((r) => r.day))].map((d) => ({
        day: d,
        average: stats(month.filter((r) => r.day === d)).average,
      })),
    });
  });
  app.use((err, req, res, next) => {
    if (err.status === 400) return fail(res, "Invalid request.");
    console.error(err.message);
    fail(res, "Could not process your request. Try again.", 500);
  });
  return app;
}
function stats(rows) {
  const values = rows.map((r) => r.value);
  if (!values.length) return { count: 0, high: null, low: null, average: null };
  return {
    count: values.length,
    high: Math.max(...values),
    low: Math.min(...values),
    average:
      Math.round((values.reduce((a, b) => a + b, 0) * 10) / values.length) / 10,
  };
}
