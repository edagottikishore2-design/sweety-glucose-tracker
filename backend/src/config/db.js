import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { readFileSync } from "node:fs";
const envPath = (path) => fileURLToPath(new URL(path, import.meta.url));
dotenv.config({
  path: [envPath("../../.env"), envPath("../../../.env")],
  quiet: true,
});

export const schema = readFileSync(
  new URL("../../database/schema.sql", import.meta.url),
  "utf8",
);
export async function connect() {
  if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL in .env");
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query(schema);
  return pool;
}
