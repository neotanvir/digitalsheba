import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "admin_session";
const MAX_AGE = 60 * 60 * 24 * 7;

function config() {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.SESSION_SECRET;
  return password && secret ? { password, secret } : null;
}

export const authConfigured = () => config() !== null;

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

// The password is part of the key, so changing it signs everyone out.
const sign = (expires: string, c: { password: string; secret: string }) =>
  createHmac("sha256", `${c.secret}:${c.password}`).update(expires).digest("hex");

export async function isAdmin() {
  const c = config();
  const value = (await cookies()).get(COOKIE)?.value;
  if (!c || !value) return false;
  const [expires, signature] = value.split(".");
  return Number(expires) > Date.now() && !!signature && same(signature, sign(expires, c));
}

/** Call at the top of every admin page and admin action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function signIn(password: string) {
  const c = config();
  if (!c || !same(password, c.password)) return false;
  const expires = String(Date.now() + MAX_AGE * 1000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires, c)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
  return true;
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}
