import "server-only";
import { createHash } from "node:crypto";

const cloud = () => process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

export const uploadsEnabled = () => !!(cloud() && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

/** Signed upload. Returns the public ID to store on the product. */
export async function uploadImage(file: File): Promise<string> {
  const params = { folder: "products", timestamp: String(Math.floor(Date.now() / 1000)) };
  const toSign = `folder=${params.folder}&timestamp=${params.timestamp}${process.env.CLOUDINARY_API_SECRET}`;
  const body = new FormData();
  body.set("file", file);
  body.set("folder", params.folder);
  body.set("timestamp", params.timestamp);
  body.set("api_key", process.env.CLOUDINARY_API_KEY!);
  body.set("signature", createHash("sha1").update(toSign).digest("hex"));

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud()}/image/upload`, { method: "POST", body });
  const result = (await response.json()) as { public_id?: string; error?: { message: string } };
  if (!response.ok || !result.public_id) throw new Error(result.error?.message ?? "Upload failed");
  return result.public_id;
}
