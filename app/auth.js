import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "pl_auth";

export const token = (value) =>
  createHmac("sha256", process.env.SITE_PASSWORD || "").update(value).digest("hex");

export const same = (a, b) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function isAuthed() {
  if (!process.env.SITE_PASSWORD) return false;
  const value = (await cookies()).get(COOKIE)?.value || "";
  return same(value, token("session"));
}
