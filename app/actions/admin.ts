"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, signIn, signOut } from "@/lib/auth";
import * as db from "@/lib/db";
import { allow } from "@/lib/rate-limit";
import { ORDER_STATUSES, type Landing, type OrderStatus, type NewProduct } from "@/lib/types";

export type FormState = { error?: string; saved?: boolean };

const text = (data: FormData, key: string, max = 500) => String(data.get(key) ?? "").trim().slice(0, max);
const lines = (data: FormData, key: string) =>
  text(data, key, 10_000).split("\n").map((l) => l.trim()).filter(Boolean);

export async function login(_: FormState, data: FormData): Promise<FormState> {
  if (!(await allow("login", 8, 15 * 60_000))) return { error: "Too many attempts. Try again in 15 minutes." };
  if (!(await signIn(text(data, "email", 150), String(data.get("password") ?? "")))) return { error: "Wrong email or password." };
  redirect("/admin");
}

export async function logout() {
  await signOut();
  redirect("/admin/login");
}

export async function changeOrderStatus(data: FormData) {
  const user = await requireAdmin();
  const id = Number(data.get("id"));
  const status = String(data.get("status")) as OrderStatus;
  if (!Number.isInteger(id) || !ORDER_STATUSES.includes(status)) return;
  await db.setOrderStatus(id, status, { id: user.id, name: user.name });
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

  const color = text(data, "color");
  const product: NewProduct = {
    slug,
    name,
    price,
    oldPrice,
    categories: data.getAll("categories").map(String),
    color: /^#[0-9a-f]{6}$/i.test(color) ? color : "#e62f24",
    image: text(data, "image") || undefined,
    gallery: data.getAll("gallery").map(String).filter(Boolean).slice(0, 8),
    special: data.get("special") === "on",
    hidden: data.get("hidden") === "on",
    physical: data.get("physical") === "on",
    landing: data.get("customLanding") === "on" ? readLanding(data) : undefined,
  };

  await (original ? db.updateProduct(product) : db.insertProduct(product));
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function removeProduct(data: FormData) {
  await requireAdmin("ADMIN");
  await db.deleteProduct(text(data, "slug", 80));
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function saveSettings(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin("ADMIN");
  const whatsapp = text(data, "whatsapp").replace(/[\s+-]/g, "");
  if (whatsapp && !/^\d{10,15}$/.test(whatsapp)) {
    return { error: "WhatsApp number: include the country code, digits only (8801XXXXXXXXX)." };
  }
  if (/^01\d{9}$/.test(whatsapp)) return { error: "Add the country code: 88 before 01…" };
  const name = text(data, "name", 60);
  if (!name) return { error: "Store name is required." };

  // "icon | title | description | popular"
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
    logo: text(data, "logo") || undefined,
    heroTitle: text(data, "heroTitle"),
    heroHighlight: text(data, "heroHighlight"),
    categories: (await db.getSettings()).categories,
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

export async function bulkProducts(action: "show" | "hide" | "delete", slugs: string[]) {
  await requireAdmin(action === "delete" ? "ADMIN" : "MANAGER");
  if (!["show", "hide", "delete"].includes(action) || !Array.isArray(slugs)) return;
  for (const product of (await db.getAllProducts()).filter((p) => slugs.includes(p.slug))) {
    if (action === "delete") await db.deleteProduct(product.slug);
    else await db.updateProduct({ ...product, hidden: action === "hide" });
  }
  revalidatePath("/", "layout");
}

/** Replaces one category name on every product that uses it; null removes it. */
async function retagProducts(from: string, to: string | null) {
  for (const product of await db.getAllProducts()) {
    if (!product.categories.includes(from)) continue;
    const categories = product.categories.flatMap((c) => (c !== from ? [c] : to ? [to] : []));
    await db.updateProduct({ ...product, categories });
  }
}

export async function saveCategory(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const original = text(data, "original", 40);
  const name = text(data, "name", 40);
  const icon = text(data, "icon", 8) || "📦";
  if (!name) return { error: "Name is required." };

  const settings = await db.getSettings();
  if (name !== original && settings.categories.some((c) => c.name === name)) {
    return { error: "That category already exists." };
  }
  const categories = original
    ? settings.categories.map((c) => (c.name === original ? { name, icon } : c))
    : [...settings.categories, { name, icon }];
  await db.saveSettings({ ...settings, categories });
  if (original && original !== name) await retagProducts(original, name);
  revalidatePath("/", "layout");
  return { saved: true };
}

export async function removeCategory(name: string) {
  await requireAdmin("ADMIN");
  const settings = await db.getSettings();
  await db.saveSettings({ ...settings, categories: settings.categories.filter((c) => c.name !== name) });
  await retagProducts(name, null);
  revalidatePath("/", "layout");
}

export async function saveShipping(data: FormData) {
  await requireAdmin();
  const id = Number(data.get("id"));
  if (!Number.isInteger(id)) return;
  await db.setShipping(id, text(data, "courier", 60), text(data, "tracking", 80));
  revalidatePath("/admin", "layout");
}

export async function saveCourier(_: FormState, data: FormData): Promise<FormState> {
  await requireAdmin();
  const id = text(data, "id", 80);
  const name = text(data, "name", 60);
  const trackingUrl = text(data, "trackingUrl", 300);
  if (!name) return { error: "Name is required." };
  if (trackingUrl && !/^https?:\/\//i.test(trackingUrl)) return { error: "The tracking link must start with https://" };

  const couriers = await db.getCouriers();
  if (couriers.some((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) {
    return { error: "That courier already exists." };
  }
  await db.saveCouriers(
    id
      ? couriers.map((c) => (c.id === id ? { id, name, trackingUrl } : c))
      : [...couriers, { id: crypto.randomUUID(), name, trackingUrl }],
  );
  revalidatePath("/admin", "layout");
  return { saved: true };
}

export async function removeCourier(id: string) {
  await requireAdmin("ADMIN");
  await db.saveCouriers((await db.getCouriers()).filter((c) => c.id !== id));
  revalidatePath("/admin", "layout");
}
