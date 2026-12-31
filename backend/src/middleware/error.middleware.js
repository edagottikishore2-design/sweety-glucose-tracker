import { fail } from "../util/response.js";
export function handleError(err, req, res, next) {
  if (err.status === 400) return fail(res, "Invalid request.");
  console.error(err.message);
  fail(res, "Could not process your request. Try again.", 500);
}
