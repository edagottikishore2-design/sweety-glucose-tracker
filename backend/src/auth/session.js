import { createHash } from "node:crypto";
export const digest = (s) => createHash("sha256").update(s).digest("hex");
export const cookie = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
};
