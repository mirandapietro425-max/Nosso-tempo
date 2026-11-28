import { createHmac, timingSafeEqual } from "node:crypto";
const COOKIE = "nosso_tempo_session";
function validSession(token, secret) {
  if (!token || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const a = Buffer.from(signature), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try { const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")); return typeof data.sub === "string" && data.exp > Date.now(); } catch { return false; }
}
export default function proxy(request) {
  const url = new URL(request.url);
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)nosso_tempo_session=([^;]+)/);
  if (validSession(match?.[1], process.env.SESSION_SECRET)) return;
  return Response.redirect(new URL("/login.html", url), 307);
}
export const config = { runtime: "nodejs", matcher: ["/((?!login.html|api/auth/login|api/auth/logout|favicon.ico|.*\\.[^/]+$).*)"] };
