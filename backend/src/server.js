import { connect } from "./config/db.js";
import { createApp } from "./app.js";

const db = await connect();
const port = Number(process.env.PORT || 3000);
createApp(db).listen(port, (error) => {
  if (error) throw error;
  console.log("Sweety API ready at http://localhost:" + port);
});
