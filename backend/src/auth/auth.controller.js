import {
  registerUser,
  findUser,
  startSession,
  endSession,
} from "./auth.repository.js";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { cookie, digest } from "./session.js";
import { fail } from "../util/response.js";
export function authenticate(query) {
  return async (req, res) => {
    const { name, password } = req.body;
    const email =
      typeof req.body.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
      return fail(res, "Enter a valid email address.");
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72
    )
      return fail(
        res,
        "Use at least 8 characters and at most 72 bytes for your password.",
      );
    let user;
    if (req.path === "/register") {
      if (typeof name !== "string" || !name.trim() || name.length > 80)
        return fail(res, "Enter a name up to 80 characters.");
      [user] = await registerUser(query, [
        name.trim(),
        email,
        await bcrypt.hash(password, 12),
      ]);
      if (!user) return fail(res, "Email already registered.", 409);
    } else {
      [user] = await findUser(query, [email]);
      if (!user || !(await bcrypt.compare(password, user.hash)))
        return fail(res, "Incorrect email or password.", 401);
    }
    const token = randomBytes(32).toString("hex");
    await startSession(query, [digest(token), user.id]);
    res
      .cookie("sid", token, { ...cookie, maxAge: 604800000 })
      .json({ name: user.name });
  };
}
export function logout(query) {
  return async (req, res) => {
    await endSession(query, [req.key]);
    res.clearCookie("sid", cookie).sendStatus(204);
  };
}
