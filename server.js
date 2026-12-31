import { connect } from "./db.js";
import { createApp } from "./app.js";
const db = await connect();
createApp(db).listen(process.env.PORT || 3000, () =>
  console.log("Sweety is ready"),
);
