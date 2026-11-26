import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { findUser, findUserByEmail } from "./db";
import { checkPassword, hashPassword } from "./password";
import { hasRole, type Role, type SessionUser } from "./types";

// Two kinds of login:
//  - the owner, using ADMIN_PASSWORD from the environment (id 0, always Super Admin);
//  - team members created in the dashboard, using email and password.

const COOKIE = "admin_session";
const MAX_AGE = 60 * 60 * 24 * 7;
const OWNER: SessionUser = { id: 0, name: "Owner", email: "", role: "SUPER_ADMIN" };

function config() {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.SESSION_SECRET;
  return password && secret ? { password, secret } : null;
}

export const authConfigured = () => config() !== null;

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

// The owner password is part of the owner's key, so changing it signs the owner out.
const sign = (payload: string, id: number, c: { password: string; secret: string }) =>
  createHmac("sha256", id === 0 ? `${c.secret}:${c.password}` : c.secret).update(payload).digest("hex");

export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const c = config();
  const value = (await cookies()).get(COOKIE)?.value;
  if (!c || !value) return null;
  const [id, version, expires, signature] = value.split(".");
  const userId = Number(id);
  if (!signature || !(Number(expires) > Date.now()) || !same(signature, sign(`${id}.${version}.${expires}`, userId, c))) return null;
  if (userId === 0) return OWNER;
  // Read every time, so disabling a user or changing their password takes effect at once.
  const user = await findUser(userId);
  if (!user || !user.active || user.version !== Number(version)) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
});

/** Call at the top of every admin page and admin action. */
export async function requireAdmin(minimum: Role = "MANAGER") {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (!hasRole(user, minimum)) redirect("/admin");
  return user;
}

export async function startSession(id: number, version: number) {
  const c = config();
  if (!c) return;
  const payload = `${id}.${version}.${Date.now() + MAX_AGE * 1000}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload, id, c)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function signIn(email: string, password: string) {
  const c = config();
  if (!c) return false;
  if (!email) {
    if (!same(password, c.password)) return false;
    await startSession(0, 0);
    return true;
  }
  const user = await findUserByEmail(email);
  // Hash even for unknown emails so timing does not reveal which accounts exist.
  const ok = user ? await checkPassword(password, user.password) : (await hashPassword(password), false);
  if (!user || !ok || !user.active) return false;
  await startSession(user.id, user.version);
  return true;
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}
