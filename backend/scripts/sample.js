import bcrypt from "bcryptjs";
import { today } from "../../shared/readings.js";
export async function seed(db, password) {
  if (!password || password.length < 8 || Buffer.byteLength(password) > 72)
    throw Error("Set DEMO_PASSWORD (8 characters minimum, 72 bytes maximum)");
  const {
    rows: [user],
  } = await db.query(
    "INSERT INTO users(name,email,hash) VALUES('Maya Rao','demo@example.com',$1) ON CONFLICT DO NOTHING RETURNING id",
    [await bcrypt.hash(password, 12)],
  );
  if (!user) return console.log("Demo email already exists. Left unchanged.");
  await db.query(
    `INSERT INTO readings(owner_id,day,slot,value)
 SELECT $1,$2::date-i,s,(ARRAY[93,127,119,132])[s+1]+((i*13+s*7)%17)-8+round(9*sin(i*1.4))::int
 FROM generate_series(0,62) i CROSS JOIN generate_series(0,3) s WHERE i>0 OR s<3`,
    [user.id, today()],
  );
}
