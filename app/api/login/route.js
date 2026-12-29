import { NextResponse } from "next/server";
import { COOKIE, token, same } from "../../auth";

export async function POST(req) {
  const form = await req.formData();
  const given = String(form.get("password") || "").trim();
  const real = process.env.SITE_PASSWORD;
  const ok = !!real && same(token(given), token(real));

  await new Promise((r) => setTimeout(r, 800)); // guessing slow kore
  const res = NextResponse.redirect(new URL(ok ? "/" : "/?wrong=1", req.url), 303);
  if (ok) {
    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      new URL(req.url).protocol === "https:";
    res.cookies.set(COOKIE, token("session"), {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}
