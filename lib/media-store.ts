import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

// Cloudinary when its keys are set; otherwise files are kept in .data/uploads.
const DIR = path.join(process.cwd(), ".data", "uploads");
export const MAX_BYTES = 4 * 1024 * 1024; // hosts such as Vercel reject larger requests
const NAME = /^[a-f0-9-]{36}\.(jpg|png|webp|gif)$/;
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

const cloud = () => process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
export const usingCloudinary = () => !!(cloud() && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

/** Judged by the file's first bytes, not by its name. SVG is rejected: it can carry scripts. */
function sniff(b: Buffer) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  if (/^GIF8[79]a/.test(b.toString("latin1", 0, 6))) return "gif";
  return null;
}

async function cloudinary(action: "upload" | "destroy", params: Record<string, string>, file?: File) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signed = { ...params, timestamp };
  const toSign = Object.entries(signed).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("&");
  const body = new FormData();
  for (const [key, value] of Object.entries(signed)) body.set(key, value);
  if (file) body.set("file", file);
  body.set("api_key", process.env.CLOUDINARY_API_KEY!);
  body.set("signature", createHash("sha1").update(toSign + process.env.CLOUDINARY_API_SECRET).digest("hex"));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud()}/image/${action}`, { method: "POST", body });
  const result = (await response.json()) as { public_id?: string; error?: { message: string } };
  if (!response.ok) throw new Error(result.error?.message ?? "Cloudinary request failed");
  return result;
}

/** Returns the value to store on a product, and where the file went. */
export async function storeImage(file: File): Promise<{ src: string; source: "cloudinary" | "local" }> {
  if (file.size === 0 || file.size > MAX_BYTES) throw new Error("Images must be under 4 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const extension = sniff(bytes);
  if (!extension) throw new Error("Only JPG, PNG, WebP and GIF images are allowed.");

  if (usingCloudinary()) {
    const result = await cloudinary("upload", { folder: "products" }, file);
    return { src: result.public_id!, source: "cloudinary" };
  }
  if (process.env.VERCEL) throw new Error("Add the Cloudinary keys in the Vercel project settings to upload images.");
  const name = `${randomUUID()}.${extension}`;
  await mkdir(DIR, { recursive: true });
  await writeFile(path.join(DIR, name), bytes);
  return { src: `/media/${name}`, source: "local" };
}

export async function deleteStored(src: string, source: string) {
  if (source === "cloudinary" && usingCloudinary()) await cloudinary("destroy", { public_id: src });
  const name = src.replace("/media/", "");
  if (source === "local" && NAME.test(name)) await unlink(path.join(DIR, name)).catch(() => {});
}

export async function readLocal(name: string) {
  if (!NAME.test(name)) return null;
  try {
    return { bytes: await readFile(path.join(DIR, name)), type: TYPES[name.split(".")[1]] };
  } catch {
    return null;
  }
}
