import { seed } from "./sample.js";
import { connect } from "../src/config/db.js";
const db = await connect();
try {
  await seed(db, process.env.DEMO_PASSWORD);
} finally {
  await db.end();
}
