import { readLocal } from "@/lib/media-store";

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const file = await readLocal((await params).name);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "public, max-age=31536000, immutable", // names are never reused
      "X-Content-Type-Options": "nosniff",
    },
  });
}
