"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, signIn, signOut } from "@/lib/auth";
import { uploadImage, uploadsEnabled } from "@/lib/cloudinary";
import * as db from "@/lib/db";
import { allow } from "@/lib/rate-limit";
import { ORDER_STATUSES, type Landing, type OrderStatus, type Product } from "@/lib/types";

export type FormState = { error?: string; saved?: boolean };

const text = (data: FormData, key: string, max = 500) => String(data.get(key) ?? "").trim().slice(0, max);
const lines = (data: FormData, key: string) =>
  text(data, key, 10_000).split("\n").map((l) => l.trim()).filter(Boolean);

export async function login(_: FormState, data: FormData): Promise<FormState> {
  if (!(await allow("login", 8, 15 * 60_000))) return { error: "Too many attempts. Try again in 15 minutes." };
  if (!(await signIn(String(data.get("password") ?? "")))) return { error: "Wrong password." };
  redirect("/admin");
}

export async function logout() {
  await signOut();
  redirect("/admin/login");
}

export async function changeOrderStatus(data: FormData) {
  await requireAdmin();
  const id = Number(data.get("id"));
  const status = String(data.get("status")) as OrderStatus;
  if (!Number.isInteger(id) || !ORDER_STATUSES.includes(status)) return;
  await db.setOrderStatus(id, status);
  revalidatePath("/admin", "layout");
}

function readLanding(data: FormData): Landing {
  const t = (key: string) => text(data, `landing.${key}`);
  const l = (key: string) => lines(data, `landing.${key}`);
  return {
    tag: t("tag"),
    kicker: t("kicker"),
    headline: t("headline"),
    headlineHighlight: t("headlineHighlight"),
    lead: t("lead"),
    leadBold: t("leadBold"),
    learn: l("learn"),
    badge: t("badge"),
    cta: t("cta"),
    facts: l("facts"),
    why: { eyebrow: t("why.eyebrow"), title: t("why.title"), titleHighlight: t("why.titleHighlight"), cards: l("why.cards") },
    audience: {
      eyebrow: t("audience.eyebrow"),
      title: t("audience.title"),
      items: l("audience.items"),
      cta: t("audience.cta"),
      note: t("audience.note"),
    },
  };
}

export async function saveProduct(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const original = text(data, "original");
  const slug = original || text(data, "slug", 80).toLowerCase();
  const name = text(data, "name", 150);
  const price = Number(data.get("price"));
  const oldPrice = Number(data.get("oldPrice") || price);

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { error: "Link name: use lowercase letters, numbers and hyphens only." };
  if (!name) return { error: "Name is required." };
  if (slug === "new") return { error: "\"new\" is reserved. Choose another link name." };
  if (!Number.isInteger(price) || price < 0 || !Number.isInteger(oldPrice) || oldPrice < 0) {
    return { error: "Prices must be whole numbers." };
  }

  const exists = (await db.getAllProducts()).some((p) => p.slug === slug);
  if (!original && exists) return { error: "Another product already uses that link name." };
  if (original && !exists) return { error: "This product no longer exists." };

  let image = text(data, "image");
  const file = data.get("file");
  if (file instanceof File && file.size > 0) {
    if (!uploadsEnabled()) return { error: "Uploads need the Cloudinary keys in .env.local." };
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) return { error: "Choose an image under 5 MB." };
    try {
      image = await uploadImage(file);
    } catch (e) {
      return { error: `Image upload failed: ${e instanceof Error ? e.message : "unknown error"}` };
    }
  }

  const color = text(data, "color");
  const product: Product = {
    slug,
    name,
    price,
    oldPrice,
    categories: data.getAll("categories").map(String),
    color: /^#[0-9a-f]{6}$/i.test(color) ? color : "#e62f24",
    image: image || undefined,
    special: data.get("special") === "on",
    hidden: data.get("hidden") === "on",
    landing: data.get("customLanding") === "on" ? readLanding(data) : undefined,
  };

  await (original ? db.updateProduct(product) : db.insertProduct(product));
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function removeProduct(data: FormData) {
  await requireAdmin();
  await db.deleteProduct(text(data, "slug", 80));
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function saveSettings(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const whatsapp = text(data, "whatsapp").replace(/[\s+-]/g, "");
  if (whatsapp && !/^\d{10,15}$/.test(whatsapp)) {
    return { error: "WhatsApp number: include the country code, digits only (8801XXXXXXXXX)." };
  }
  if (/^01\d{9}$/.test(whatsapp)) return { error: "Add the country code: 88 before 01…" };
  const name = text(data, "name", 60);
  if (!name) return { error: "Store name is required." };

  // "icon | name" and "icon | title | description | popular"
  const categories = lines(data, "categories").map((line) => {
    const parts = line.split("|").map((p) => p.trim());
    return parts.length > 1 ? { icon: parts[0], name: parts[1] } : { icon: "📦", name: parts[0] };
  });
  const services = lines(data, "services").flatMap((line) => {
    const [icon, title, body, flag] = line.split("|").map((p) => p.trim());
    return title ? [{ icon, title, text: body ?? "", popular: flag === "popular" }] : [];
  });

  await db.saveSettings({
    name,
    domain: text(data, "domain"),
    description: text(data, "description"),
    whatsapp,
    phone: text(data, "phone", 30),
    heroTitle: text(data, "heroTitle"),
    heroHighlight: text(data, "heroHighlight"),
    categories,
    services,
  });

  const pages = await db.getPages();
  for (const key of Object.keys(pages)) {
    pages[key] = { title: text(data, `page.${key}.title`) || pages[key].title, body: lines(data, `page.${key}.body`) };
  }
  await db.savePages(pages);

  revalidatePath("/", "layout");
  return { saved: true };
}
