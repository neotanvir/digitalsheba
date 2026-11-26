import "server-only";
import { createClient, type Client, type Row } from "@libsql/client";
import { mkdirSync } from "node:fs";
import { cache } from "react";
import { pages as seedPages } from "@/data/seed/pages";
import { products as seedProducts } from "@/data/seed/products";
import { settings as seedSettings } from "@/data/seed/site";
import type { Order, OrderItem, OrderStatus, Pages, Product, Settings } from "./types";

let ready: Promise<Client> | undefined;

async function open(): Promise<Client> {
  const url = process.env.DATABASE_URL || "file:.data/store.db";
  if (url.startsWith("file:.data/")) mkdirSync(".data", { recursive: true });
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });

  await client.batch(
    [
      "CREATE TABLE IF NOT EXISTS products (slug TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL)",
      "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
      `CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, name TEXT NOT NULL,
        email TEXT NOT NULL, phone TEXT NOT NULL, items TEXT NOT NULL, total INTEGER NOT NULL, status TEXT NOT NULL)`,
    ],
    "write",
  );

  // Seed once. The settings row marks that, so deleting every product does not bring samples back.
  const seeded = await client.execute("SELECT 1 FROM settings WHERE key = 'site'");
  if (seeded.rows.length === 0) {
    await client.batch(
      [
        ...seedProducts.map((p, i) => ({
          sql: "INSERT OR IGNORE INTO products (slug, position, data) VALUES (?, ?, ?)",
          args: [p.slug, i, JSON.stringify(p)],
        })),
        { sql: "INSERT OR IGNORE INTO settings VALUES ('pages', ?)", args: [JSON.stringify(seedPages)] },
        { sql: "INSERT OR IGNORE INTO settings VALUES ('site', ?)", args: [JSON.stringify(seedSettings)] },
      ],
      "write",
    );
  }
  return client;
}

function db() {
  ready ??= open().catch((error) => {
    ready = undefined; // allow a retry on the next request
    throw error;
  });
  return ready;
}

async function readSetting<T>(key: string, fallback: T): Promise<T> {
  const result = await (await db()).execute({ sql: "SELECT value FROM settings WHERE key = ?", args: [key] });
  return result.rows[0] ? (JSON.parse(String(result.rows[0].value)) as T) : fallback;
}

async function writeSetting(key: string, value: unknown) {
  await (await db()).execute({
    sql: "INSERT INTO settings VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    args: [key, JSON.stringify(value)],
  });
}

export const getSettings = cache(() => readSetting<Settings>("site", seedSettings));
export const getPages = cache(() => readSetting<Pages>("pages", seedPages));
export const saveSettings = (value: Settings) => writeSetting("site", value);
export const savePages = (value: Pages) => writeSetting("pages", value);

export const getAllProducts = cache(async (): Promise<Product[]> => {
  const result = await (await db()).execute("SELECT data FROM products ORDER BY position, slug");
  return result.rows.map((row) => JSON.parse(String(row.data)) as Product);
});

/** Products visible on the store. */
export async function getProducts() {
  return (await getAllProducts()).filter((p) => !p.hidden);
}

export async function getProduct(slug: string) {
  return (await getProducts()).find((p) => p.slug === slug);
}

export async function insertProduct(product: Product) {
  // New products go to the top of the store.
  await (await db()).execute({
    sql: "INSERT INTO products (slug, position, data) VALUES (?, (SELECT COALESCE(MIN(position), 0) - 1 FROM products), ?)",
    args: [product.slug, JSON.stringify(product)],
  });
}

export async function updateProduct(product: Product) {
  await (await db()).execute({
    sql: "UPDATE products SET data = ? WHERE slug = ?",
    args: [JSON.stringify(product), product.slug],
  });
}

export async function deleteProduct(slug: string) {
  await (await db()).execute({ sql: "DELETE FROM products WHERE slug = ?", args: [slug] });
}

const toOrder = (row: Row): Order => ({
  id: Number(row.id),
  createdAt: String(row.created_at),
  name: String(row.name),
  email: String(row.email),
  phone: String(row.phone),
  items: JSON.parse(String(row.items)) as OrderItem[],
  total: Number(row.total),
  status: String(row.status) as OrderStatus,
});

export async function createOrder(order: Omit<Order, "id" | "createdAt" | "status">) {
  const result = await (await db()).execute({
    sql: "INSERT INTO orders (created_at, name, email, phone, items, total, status) VALUES (?, ?, ?, ?, ?, ?, 'new')",
    args: [new Date().toISOString(), order.name, order.email, order.phone, JSON.stringify(order.items), order.total],
  });
  return Number(result.lastInsertRowid);
}

export async function listOrders({ status, limit = 50, offset = 0 }: { status?: OrderStatus; limit?: number; offset?: number } = {}) {
  const result = await (await db()).execute({
    sql: `SELECT * FROM orders ${status ? "WHERE status = ?" : ""} ORDER BY id DESC LIMIT ? OFFSET ?`,
    args: status ? [status, limit, offset] : [limit, offset],
  });
  return result.rows.map(toOrder);
}

export async function orderStats() {
  const result = await (await db()).execute("SELECT status, COUNT(*) AS count, SUM(total) AS total FROM orders GROUP BY status");
  return Object.fromEntries(
    result.rows.map((r) => [String(r.status), { count: Number(r.count), total: Number(r.total) }]),
  ) as Partial<Record<OrderStatus, { count: number; total: number }>>;
}

export async function setOrderStatus(id: number, status: OrderStatus) {
  await (await db()).execute({ sql: "UPDATE orders SET status = ? WHERE id = ?", args: [status, id] });
}
