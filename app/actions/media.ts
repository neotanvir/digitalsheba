"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import * as db from "@/lib/db";
import { deleteStored, storeImage } from "@/lib/media-store";
import type { Media } from "@/lib/types";

type Result = { media?: Media; error?: string };

const refresh = () => revalidatePath("/admin/media");

export async function listMedia() {
  await requireAdmin();
  return db.allMedia();
}

/** One file per call, which keeps each request under the size limit. */
export async function uploadMedia(data: FormData): Promise<Result> {
  await requireAdmin();
  const file = data.get("file");
  if (!(file instanceof File)) return { error: "Choose an image." };
  try {
    const stored = await storeImage(file);
    const media = await db.insertMedia({ ...stored, name: file.name.slice(0, 150), bytes: file.size });
    refresh();
    return { media };
  } catch (e) {
    return { error: `${file.name}: ${e instanceof Error ? e.message : "upload failed"}` };
  }
}

export async function addMediaLink(url: string): Promise<Result> {
  await requireAdmin();
  const src = String(url).trim().slice(0, 500);
  if (!/^https:\/\/[^\s]+$/i.test(src)) return { error: "Paste a full https:// image address." };
  const name = decodeURI(src.split("?")[0].split("/").pop() || "linked image").slice(0, 150);
  const media = await db.insertMedia({ src, source: "link", name, bytes: 0 });
  refresh();
  return { media };
}

export async function updateMedia(id: number, name: string, alt: string): Promise<Result> {
  await requireAdmin();
  const clean = String(name).trim().slice(0, 150);
  if (!clean) return { error: "Name is required." };
  await db.updateMedia(Number(id), clean, String(alt).trim().slice(0, 200));
  refresh();
  return {};
}

export async function deleteMedia(ids: number[]): Promise<{ error?: string; deleted: number }> {
  await requireAdmin("ADMIN");
  const [media, products, settings] = await Promise.all([db.allMedia(), db.getAllProducts(), db.getSettings()]);
  const used = new Set([settings.logo, ...products.flatMap((p) => [p.image, ...(p.gallery ?? [])])]);
  let deleted = 0;
  const kept: string[] = [];

  for (const item of media.filter((m) => Array.isArray(ids) && ids.includes(m.id))) {
    if (used.has(item.src)) {
      kept.push(item.name);
      continue;
    }
    try {
      await deleteStored(item.src, item.source);
      await db.deleteMediaRow(item.id);
      deleted++;
    } catch {
      kept.push(item.name);
    }
  }
  refresh();
  return { deleted, error: kept.length ? `Not deleted (in use, or removal failed): ${kept.join(", ")}` : undefined };
}
