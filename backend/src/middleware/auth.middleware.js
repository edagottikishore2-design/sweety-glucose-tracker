import { digest } from "../auth/session.js";
import { fail } from "../util/response.js";
export function requireUser(query) {
  return async (req, res, next) => {
    const key = digest(String(req.cookies.sid || ""));
    const [user] = await query(
      "SELECT id,name FROM users JOIN sessions ON owner_id=id WHERE digest=$1 AND expires>now()",
      [key],
    );
    if (!user) return fail(res, "Please sign in.", 401);
    req.user = user;
    req.key = key;
    next();
  };
}
