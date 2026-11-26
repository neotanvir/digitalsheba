"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, startSession } from "@/lib/auth";
import * as db from "@/lib/db";
import { checkPassword, hashPassword, MIN_PASSWORD } from "@/lib/password";
import { canManage, ROLES, type Role } from "@/lib/types";

type State = { error?: string; saved?: boolean };

const text = (data: FormData, key: string, max = 150) => String(data.get(key) ?? "").trim().slice(0, max);
const emailOk = (email: string) => /^\S+@\S+\.\S+$/.test(email);
const tooShort = `Passwords need at least ${MIN_PASSWORD} characters.`;
const refresh = () => revalidatePath("/admin", "layout");

export async function saveUser(_: State, data: FormData): Promise<State> {
  const actor = await requireAdmin("ADMIN");
  const id = Number(data.get("id")) || 0;
  const name = text(data, "name", 80);
  const email = text(data, "email").toLowerCase();
  const role = text(data, "role") as Role;
  const password = String(data.get("password") ?? "");
  const active = data.get("active") === "on";

  if (!name || !emailOk(email)) return { error: "Enter a name and a valid email." };
  if (!ROLES.includes(role) || !canManage(actor, role)) return { error: "You cannot give that role." };

  const existing = id ? await db.findUser(id) : undefined;
  if (id && !existing) return { error: "That user no longer exists." };
  if (existing && !canManage(actor, existing.role)) return { error: "You cannot edit this user." };
  if (existing?.id === actor.id) return { error: "Change your own details on the Profile page." };
  const sameEmail = await db.findUserByEmail(email);
  if (sameEmail && sameEmail.id !== id) return { error: "That email is already used." };
  if ((!id || password) && password.length < MIN_PASSWORD) return { error: tooShort };

  if (!existing) {
    await db.insertUser({ name, email, role, password: await hashPassword(password) });
  } else {
    // A new password, a new role or disabling the account signs that user out.
    const signOut = !!password || role !== existing.role || !active;
    await db.updateUser({
      ...existing,
      name,
      email,
      role,
      active,
      password: password ? await hashPassword(password) : existing.password,
      version: existing.version + (signOut ? 1 : 0),
    });
  }
  refresh();
  return { saved: true };
}

export async function deleteUser(id: number) {
  const actor = await requireAdmin("ADMIN");
  const user = await db.findUser(Number(id));
  if (!user || user.id === actor.id || !canManage(actor, user.role)) return;
  await db.deleteUserRow(user.id);
  refresh();
}

export async function saveProfile(_: State, data: FormData): Promise<State> {
  const actor = await requireAdmin();
  const user = actor.id ? await db.findUser(actor.id) : undefined;
  if (!user) return { error: "The owner login is managed in .env.local." };
  const name = text(data, "name", 80);
  const email = text(data, "email").toLowerCase();
  if (!name || !emailOk(email)) return { error: "Enter a name and a valid email." };
  const sameEmail = await db.findUserByEmail(email);
  if (sameEmail && sameEmail.id !== user.id) return { error: "That email is already used." };
  // Changing the login email needs proof, like changing the password.
  if (email !== user.email && !(await checkPassword(String(data.get("current") ?? ""), user.password))) {
    return { error: "Enter your current password to change your email." };
  }
  await db.updateUser({ ...user, name, email });
  refresh();
  return { saved: true };
}

export async function changePassword(_: State, data: FormData): Promise<State> {
  const actor = await requireAdmin();
  const user = actor.id ? await db.findUser(actor.id) : undefined;
  if (!user) return { error: "The owner password is managed in .env.local." };
  const next = String(data.get("password") ?? "");
  if (!(await checkPassword(String(data.get("current") ?? ""), user.password))) return { error: "Current password is wrong." };
  if (next.length < MIN_PASSWORD) return { error: tooShort };
  if (next !== String(data.get("confirm") ?? "")) return { error: "The new passwords do not match." };
  const version = user.version + 1; // signs out other devices
  await db.updateUser({ ...user, password: await hashPassword(next), version });
  await startSession(user.id, version);
  return { saved: true };
}
