import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../db.js";
import { createApp } from "../app.js";
const db = new PGlite(),
  app = createApp(db);
const a = request.agent(app),
  b = request.agent(app);
const credentials = {
  name: "Sam",
  email: "sam@example.com",
  password: "some-password",
};
const day = "2024-01-01";
const add = (agent, slot, value, when = day) =>
  agent.post("/readings").send({ slot, value, day: when });
before(async () => {
  await db.exec(schema);
  await a.post("/register").send(credentials).expect(200);
  await b
    .post("/register")
    .send({ ...credentials, email: "b@example.org" })
    .expect(200);
});
after(() => db.close());
test("password is hashed, login and logout enforce session", async () => {
  const hash = (await db.query("SELECT hash FROM users LIMIT 1")).rows[0].hash;
  assert.match(hash, /^\$2/);
  const c = request.agent(app);
  await c.get("/readings").expect(401);
  await c
    .post("/login")
    .send({ ...credentials, password: "bad-password" })
    .expect(401);
  await c.post("/login").send(credentials).expect(200);
  await c.post("/logout").send({}).expect(204);
  await c.get("/me").expect(401);
});
test("invalid values, dates and slots", async () => {
  for (const v of [null, 39, 601, 55.5, "45", false])
    await add(a, 0, v).expect(400);
  for (const d of ["2023-02-29", "2999-10-10"])
    await add(a, 0, 90, d).expect(400);
  await add(a, 4, 90).expect(400);
});
test("per-user isolation, conflicts, editing and deletion", async () => {
  const {
    body: { id },
  } = await add(a, 0, 40).expect(201);
  await add(a, 0, 90).expect(409);
  await b.get("/readings").expect(200, []);
  await b
    .put("/readings/" + id)
    .send({ day, slot: 1, value: 90 })
    .expect(404);
  await b.delete("/readings/" + id).expect(404);
  await add(b, 0, 600).expect(201);
  for (let s = 1; s < 4; s++) await add(a, s, 100).expect(201);
  await add(a, 2, 100).expect(409, /only 4/);
  await a
    .put("/readings/" + id)
    .send({ day, slot: 1, value: 90 })
    .expect(409);
  await a
    .put("/readings/" + id)
    .send({ day, slot: 0, value: 90 })
    .expect(200);
  await a.delete("/readings/" + id).expect(204);
  assert.equal((await a.get("/readings?page=2&limit=2")).body.length, 1);
});
test("January rollover, inclusive dates, rounding and empty days", async () => {
  for (const [d, v] of [
    ["2023-11-30", 110],
    ["2023-12-01", 99],
    ["2023-12-31", 103],
    ["2024-01-02", 90],
    ["2024-01-03", 91],
    ["2024-01-04", 108],
  ])
    await add(b, 0, v, d).expect(201);
  const { body: r } = await b.get("/reports?day=2024-01-03").expect(200);
  assert.deepEqual(r.previous, { count: 2, high: 103, low: 99, average: 101 });
  assert.deepEqual(r.mtd, { count: 3, high: 600, low: 90, average: 260.3 });
  assert.equal(r.daily.average, 91);
  assert.equal((await b.get("/reports?day=2024-02-29")).body.daily.count, 0);
});
