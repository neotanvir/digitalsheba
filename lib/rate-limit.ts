import "server-only";
import { headers } from "next/headers";

// In-memory, per server instance: slows down abuse, not a full defence.
const hits = new Map<string, number[]>();

export async function allow(action: string, max: number, windowMs: number) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const key = `${action}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return false;
  hits.set(key, [...recent, now]);
  return true;
}
