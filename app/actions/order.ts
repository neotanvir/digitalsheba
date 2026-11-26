"use server";

import { createOrder, getProducts, getSettings } from "@/lib/db";
import { allow } from "@/lib/rate-limit";
import { taka } from "@/lib/utils";

type Input = { name: string; email: string; phone: string; address?: string; items: { slug: string; qty: number }[] };
type Result = { ok: true; id: number; message: string } | { ok: false; error: string };

export async function placeOrder(input: Input): Promise<Result> {
  const name = String(input.name ?? "").trim().slice(0, 100);
  const email = String(input.email ?? "").trim().slice(0, 150);
  const phone = String(input.phone ?? "").trim();
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !/^[0-9+ -]{11,17}$/.test(phone)) {
    return { ok: false, error: "Please check your name, email and phone number." };
  }

  // Names and prices come from the database, never from the browser.
  const products = await getProducts();
  let needsAddress = false;
  const items = (Array.isArray(input.items) ? input.items.slice(0, 30) : []).flatMap(({ slug, qty }) => {
    const product = products.find((p) => p.slug === slug);
    const count = Math.min(20, Math.max(0, Math.floor(Number(qty)) || 0));
    if (product?.physical && count) needsAddress = true;
    return product && count ? [{ slug, name: product.name, price: product.price, qty: count }] : [];
  });
  if (items.length === 0) return { ok: false, error: "These products are no longer available." };

  const address = needsAddress ? String(input.address ?? "").trim().slice(0, 300) : "";
  if (needsAddress && address.length < 10) return { ok: false, error: "Please enter your full delivery address." };

  if (!(await allow("order", 5, 10 * 60_000))) {
    return { ok: false, error: "Too many orders from this connection. Please try again later or message us." };
  }

  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const id = await createOrder({ name, email, phone, address, items, total });
  const settings = await getSettings();
  const message = [
    `New order #${id} — ${settings.name}`,
    ...items.map((i) => `• ${i.name} × ${i.qty} = ${taka(i.price * i.qty)}`),
    `Total: ${taka(total)}`,
    "",
    `Name: ${name}`,
    `Email: ${email}`,
    `Phone: ${phone}`,
    ...(address ? [`Address: ${address}`] : []),
  ].join("\n");

  return { ok: true, id, message };
}
