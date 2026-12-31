import "dotenv/config";
import pg from "pg";
import { readFileSync } from "node:fs";
export const schema = readFileSync(
  new URL("./schema.sql", import.meta.url),
  "utf8",
);
export async function connect() {
  if (!process.env.DATABASE_URL) throw Error("Set DATABASE_URL in .env");
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query(schema);
  return pool;
}
