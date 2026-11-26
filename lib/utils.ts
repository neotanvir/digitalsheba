export const taka = (n: number) => `৳${n.toLocaleString("en-US")}`;

export const waLink = (number: string, message?: string) =>
  `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ""}`;

/** Accepts a Cloudinary public ID, a full URL, or a /public path. */
export function imageUrl(src: string, width = 600) {
  if (/^(https?:)?\/\//.test(src) || src.startsWith("/")) return src;
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloud) return null;
  return `https://res.cloudinary.com/${cloud}/image/upload/f_auto,q_auto,c_limit,w_${width}/${src}`;
}
