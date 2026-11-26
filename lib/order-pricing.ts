import type { OrderItem, Product } from "./types";

// Prices a cart from the catalogue. Names and prices never come from the browser.
// Only type imports here, so the tests can load this file directly.

export const MAX_LINES = 30;
export const MAX_QTY = 20;

type Catalogue = Pick<Product, "id" | "slug" | "name" | "price" | "physical">[];

export function priceOrder(catalogue: Catalogue, requested: unknown) {
  const quantities = new Map<string, number>();
  for (const line of Array.isArray(requested) ? requested.slice(0, MAX_LINES) : []) {
    const slug = String(line?.slug ?? "");
    const qty = Math.floor(Number(line?.qty)) || 0;
    // Repeated lines for one product are combined.
    if (qty > 0) quantities.set(slug, Math.min(MAX_QTY, (quantities.get(slug) ?? 0) + qty));
  }

  const items: OrderItem[] = [];
  let needsAddress = false;
  for (const [slug, qty] of quantities) {
    const product = catalogue.find((p) => p.slug === slug);
    if (!product) continue;
    if (product.physical) needsAddress = true;
    items.push({ productId: product.id, slug, name: product.name, price: product.price, qty });
  }
  return { items, total: items.reduce((sum, i) => sum + i.price * i.qty, 0), needsAddress };
}
