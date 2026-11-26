import "server-only";
import { createClient, type Client, type Row } from "@libsql/client";
import { mkdirSync } from "node:fs";
import { cache } from "react";
import { pages as seedPages } from "@/data/seed/pages";
import { products as seedProducts } from "@/data/seed/products";
import { settings as seedSettings } from "@/data/seed/site";
import type { Courier, Media, Order, OrderItem, OrderStatus, Role, User, Pages, Product, Settings } from "./types";

let ready: Promise<Client> | undefined;

async function open(): Promise<Client> {
  // Vercel's disk is read-only and temporary, so a local database cannot work there.
  if (process.env.VERCEL && !process.env.DATABASE_URL) {
    throw new Error("Set DATABASE_URL and DATABASE_AUTH_TOKEN (a Turso database) in the Vercel project settings.");
  }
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

  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, role TEXT NOT NULL,
        password TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS media (
        id INTEGER PRIMARY KEY AUTOINCREMENT, src TEXT NOT NULL, source TEXT NOT NULL, name TEXT NOT NULL,
        alt TEXT NOT NULL DEFAULT '', bytes INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
    ],
    "write",
  );

  // Columns added after the first release.
  const columns = (await client.execute("PRAGMA table_info(orders)")).rows.map((r) => String(r.name));
  for (const column of ["address", "courier", "tracking"]) {
    if (columns.includes(column)) continue;
    try {
      await client.execute(`ALTER TABLE orders ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
    } catch (error) {
      // Another server instance may have added it a moment earlier.
      if (!String(error).includes("duplicate column")) throw error;
    }
  }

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
  address: String(row.address),
  courier: String(row.courier),
  tracking: String(row.tracking),
});

export async function createOrder(order: Pick<Order, "name" | "email" | "phone" | "address" | "items" | "total">) {
  const result = await (await db()).execute({
    sql: "INSERT INTO orders (created_at, name, email, phone, items, total, status, address) VALUES (?, ?, ?, ?, ?, ?, 'new', ?)",
    args: [new Date().toISOString(), order.name, order.email, order.phone, JSON.stringify(order.items), order.total, order.address],
  });
  return Number(result.lastInsertRowid);
}

/** Newest first. Filtering happens in memory, which suits a small store. */
export const allOrders = cache(async () => {
  const result = await (await db()).execute("SELECT * FROM orders ORDER BY id DESC");
  return result.rows.map(toOrder);
});

export async function orderStats() {
  const result = await (await db()).execute("SELECT status, COUNT(*) AS count, SUM(total) AS total FROM orders GROUP BY status");
  return Object.fromEntries(
    result.rows.map((r) => [String(r.status), { count: Number(r.count), total: Number(r.total) }]),
  ) as Partial<Record<OrderStatus, { count: number; total: number }>>;
}

export async function setOrderStatus(id: number, status: OrderStatus) {
  await (await db()).execute({ sql: "UPDATE orders SET status = ? WHERE id = ?", args: [status, id] });
}

export async function setShipping(id: number, courier: string, tracking: string) {
  await (await db()).execute({ sql: "UPDATE orders SET courier = ?, tracking = ? WHERE id = ?", args: [courier, tracking, id] });
}

// Starting list; edit it on the dashboard's Courier page.
const DEFAULT_COURIERS: Courier[] = ["Pathao Courier", "Steadfast", "RedX", "Sundarban Courier", "eCourier", "Paperfly", "Store Pickup"].map(
  (name) => ({ id: name.toLowerCase().replace(/ /g, "-"), name, trackingUrl: "" }),
);

export const getCouriers = () => readSetting<Courier[]>("couriers", DEFAULT_COURIERS);
export const saveCouriers = (value: Courier[]) => writeSetting("couriers", value);

const toUser = (row: Row): User => ({
  id: Number(row.id),
  name: String(row.name),
  email: String(row.email),
  role: String(row.role) as Role,
  password: String(row.password),
  active: Number(row.active) === 1,
  version: Number(row.version),
  createdAt: String(row.created_at),
});

async function oneUser(where: string, value: string | number) {
  const result = await (await db()).execute({ sql: `SELECT * FROM users WHERE ${where} = ?`, args: [value] });
  return result.rows[0] ? toUser(result.rows[0]) : undefined;
}
export const findUser = (id: number) => oneUser("id", id);
export const findUserByEmail = (email: string) => oneUser("email", email.trim().toLowerCase());

export async function allUsers() {
  return (await (await db()).execute("SELECT * FROM users ORDER BY id")).rows.map(toUser);
}

export async function insertUser(u: Pick<User, "name" | "email" | "role" | "password">) {
  await (await db()).execute({
    sql: "INSERT INTO users (name, email, role, password, created_at) VALUES (?, ?, ?, ?, ?)",
    args: [u.name, u.email, u.role, u.password, new Date().toISOString()],
  });
}

export async function updateUser(u: User) {
  await (await db()).execute({
    sql: "UPDATE users SET name = ?, email = ?, role = ?, password = ?, active = ?, version = ? WHERE id = ?",
    args: [u.name, u.email, u.role, u.password, u.active ? 1 : 0, u.version, u.id],
  });
}

export async function deleteUserRow(id: number) {
  await (await db()).execute({ sql: "DELETE FROM users WHERE id = ?", args: [id] });
}

const toMedia = (row: Row): Media => ({
  id: Number(row.id),
  src: String(row.src),
  source: String(row.source) as Media["source"],
  name: String(row.name),
  alt: String(row.alt),
  bytes: Number(row.bytes),
  createdAt: String(row.created_at),
});

export async function allMedia() {
  return (await (await db()).execute("SELECT * FROM media ORDER BY id DESC")).rows.map(toMedia);
}

export async function insertMedia(m: Pick<Media, "src" | "source" | "name" | "bytes">): Promise<Media> {
  const createdAt = new Date().toISOString();
  const result = await (await db()).execute({
    sql: "INSERT INTO media (src, source, name, bytes, created_at) VALUES (?, ?, ?, ?, ?)",
    args: [m.src, m.source, m.name, m.bytes, createdAt],
  });
  return { ...m, id: Number(result.lastInsertRowid), alt: "", createdAt };
}

export async function updateMedia(id: number, name: string, alt: string) {
  await (await db()).execute({ sql: "UPDATE media SET name = ?, alt = ? WHERE id = ?", args: [name, alt, id] });
}

export async function deleteMediaRow(id: number) {
  await (await db()).execute({ sql: "DELETE FROM media WHERE id = ?", args: [id] });
}
