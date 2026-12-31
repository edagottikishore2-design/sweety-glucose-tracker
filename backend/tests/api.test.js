import { EventEmitter } from "node:events";
import { deleteExpiredSessions, startSessionCleanup } from "../src/auth/sessionCleanup.js";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { PGlite } from "@electric-sql/pglite";
import { schema } from "../src/config/db.js";
import { createApp } from "../src/app.js";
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

test("moving a reading across months updates both reports and keeps other users private", async () => {
  const from = "2020-02-29";
  const to = "2020-03-01";
  const {
    body: { id },
  } = await add(a, 1, 104, from).expect(201);
  await add(b, 1, 200, from).expect(201);
  const report = async () =>
    (await a.get("/reports?day=" + to).expect(200)).body;
  const beforeMove = await report();
  assert.deepEqual(beforeMove.previous, {
    count: 1,
    high: 104,
    low: 104,
    average: 104,
  });
  assert.equal(beforeMove.daily.count, 0);

  await a
    .put("/readings/" + id)
    .send({ day: to, slot: 2, value: 115 })
    .expect(200);
  const moved = await report();
  assert.equal(moved.previous.count, 0);
  assert.equal(moved.mtd.average, 115);
  assert.deepEqual(moved.readings, [{ id, day: to, slot: 2, value: 115 }]);
  assert.deepEqual(moved.trend, [{ day: to, average: 115 }]);

  await a.delete("/readings/" + id).expect(204);
  const removed = await report();
  assert.equal(removed.daily.count, 0);
  assert.deepEqual(removed.trend, []);
  assert.equal(
    (await b.get("/reports?day=" + to).expect(200)).body.previous.average,
    200,
  );
});

test("cleanup removes expired sessions and preserves active logins", async () => {
  await db.query(
    "INSERT INTO sessions(digest, owner_id, expires) SELECT 'expired-' || id, id, now() - interval '1 minute' FROM users",
  );
  const result = await deleteExpiredSessions(db);
  assert.equal(result.affectedRows, 2);
  await a.get("/me").expect(200);
  await b.get("/me").expect(200);
  const repeat = await deleteExpiredSessions(db);
  assert.equal(repeat.affectedRows, 0);
});

test("cleanup runs at startup and hourly until the server closes", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const server = new EventEmitter();
  const query = t.mock.fn(async () => {});
  startSessionCleanup({ query }, server);
  assert.equal(query.mock.callCount(), 1);
  t.mock.timers.tick(60 * 60 * 1000);
  assert.equal(query.mock.callCount(), 2);
  server.emit("close");
  t.mock.timers.tick(60 * 60 * 1000);
  assert.equal(query.mock.callCount(), 2);
});
