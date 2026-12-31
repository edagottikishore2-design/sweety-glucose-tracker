import { startDemo } from "./startDemo.js";
const server = await startDemo(Number(process.env.PORT || 3000));
console.log("Temporary demo at http://127.0.0.1:" + server.address().port);
