import { PGlite } from "@electric-sql/pglite";
import { schema } from "./db.js";
import { seed } from "./sample.js";
import { createApp } from "./app.js";
const db = new PGlite();
await db.exec(schema);
await seed(db, "DemoOnly!2026");
export const server = createApp(db).listen(3197, "127.0.0.1", () =>
  console.log("Temporary demo at http://127.0.0.1:3197"),
);
