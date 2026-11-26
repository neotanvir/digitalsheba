import "server-only";
import { createClient, type Client, type Row } from "@libsql/client";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { cache } from "react";
import { pages as seedPages } from "@/data/seed/pages";
import { products as seedProducts } from "@/data/seed/products";
import { settings as seedSettings } from "@/data/seed/site";
import { changeStatus, migrate, type Actor } from "./migrations";
import type { Courier, Media, NewProduct, OrderEvent, Order, OrderItem, OrderStatus, Role, User, Pages, Product, Settings } from "./types";

let ready: Promise<Client> | undefined;

async function open(): Promise<Client> {
  // Vercel's disk is read-only and temporary, so a local database cannot work there.
  if (process.env.VERCEL && !process.env.DATABASE_URL) {
    throw new Error("Set DATABASE_URL and DATABASE_AUTH_TOKEN (a Turso database) in the Vercel project settings.");
  }
  const url = process.env.DATABASE_URL || "file:.data/store.db";
  if (url.startsWith("file:.data/")) mkdirSync(".data", { recursive: true });
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });

  await migrate(client);

  // Seed once. The settings row marks that, so deleting every product does not bring samples back.
  const seeded = await client.execute("SELECT 1 FROM settings WHERE key = 'site'");
  if (seeded.rows.length === 0) {
    await client.batch(
      [
        ...seedProducts.map((p, i) => ({
          sql: "INSERT OR IGNORE INTO products (slug, position, data, id) VALUES (?, ?, ?, ?)",
          args: [p.slug, i, JSON.stringify(p), randomUUID()],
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
  const result = await (await db()).execute("SELECT id, data FROM products ORDER BY position, slug");
  return result.rows.map((row): Product => ({ ...(JSON.parse(String(row.data)) as NewProduct), id: String(row.id) }));
});

/** Products visible on the store. */
export async function getProducts() {
  return (await getAllProducts()).filter((p) => !p.hidden);
}

export async function getProduct(slug: string) {
  return (await getProducts()).find((p) => p.slug === slug);
}

export async function insertProduct(product: NewProduct) {
  // New products go to the top of the store.
  await (await db()).execute({
    sql: "INSERT INTO products (slug, position, data, id) VALUES (?, (SELECT COALESCE(MIN(position), 0) - 1 FROM products), ?, ?)",
    args: [product.slug, JSON.stringify(product), randomUUID()],
  });
}

export async function updateProduct(product: NewProduct & { id?: string }) {
  // The id has its own column and never changes.
  const { id: _, ...data } = product;
  await (await db()).execute({ sql: "UPDATE products SET data = ? WHERE slug = ?", args: [JSON.stringify(data), data.slug] });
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

export async function setOrderStatus(id: number, status: OrderStatus, actor: Actor) {
  await changeStatus(await db(), id, status, actor);
}

export async function orderEvents(orderIds: number[]): Promise<OrderEvent[]> {
  if (orderIds.length === 0) return [];
  const result = await (await db()).execute({
    sql: `SELECT * FROM order_events WHERE order_id IN (${orderIds.map(() => "?").join(",")}) ORDER BY id DESC`,
    args: orderIds,
  });
  return result.rows.map((r) => ({
    orderId: Number(r.order_id),
    createdAt: String(r.created_at),
    actorName: String(r.actor_name),
    from: String(r.from_status) as OrderStatus,
    to: String(r.to_status) as OrderStatus,
  }));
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
