import type { Client } from "@libsql/client";

// Database upgrades, applied in order and recorded in schema_migrations.
// Add new ones at the end; never edit one that has shipped. Each must be safe to run again,
// because databases created before this file already have some of these changes.
// No "@/..." imports here, so the tests can load this file directly.

type Migration = { id: number; name: string; up: (client: Client) => Promise<void> };

async function addColumn(client: Client, table: string, column: string, definition: string) {
  const columns = (await client.execute(`PRAGMA table_info(${table})`)).rows.map((r) => String(r.name));
  if (columns.includes(column)) return;
  try {
    await client.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  } catch (error) {
    // Another server instance may have added it a moment earlier.
    if (!String(error).includes("duplicate column")) throw error;
  }
}

const run = async (client: Client, statements: string[]) => {
  await client.batch(statements, "write");
};

export const migrations: Migration[] = [
  {
    id: 1,
    name: "products, settings, orders",
    up: (c) =>
      run(c, [
        "CREATE TABLE IF NOT EXISTS products (slug TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
        `CREATE TABLE IF NOT EXISTS orders (
          id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, name TEXT NOT NULL,
          email TEXT NOT NULL, phone TEXT NOT NULL, items TEXT NOT NULL, total INTEGER NOT NULL, status TEXT NOT NULL)`,
      ]),
  },
  {
    id: 2,
    name: "order delivery columns",
    up: async (c) => {
      for (const column of ["address", "courier", "tracking"]) await addColumn(c, "orders", column, "TEXT NOT NULL DEFAULT ''");
    },
  },
  {
    id: 3,
    name: "users and media",
    up: (c) =>
      run(c, [
        `CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, role TEXT NOT NULL,
          password TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS media (
          id INTEGER PRIMARY KEY AUTOINCREMENT, src TEXT NOT NULL, source TEXT NOT NULL, name TEXT NOT NULL,
          alt TEXT NOT NULL DEFAULT '', bytes INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
      ]),
  },
  {
    id: 4,
    name: "permanent product ids",
    up: async (c) => {
      await addColumn(c, "products", "id", "TEXT");
      // 32 random hex characters for every product that has none.
      await run(c, [
        "UPDATE products SET id = lower(hex(randomblob(16))) WHERE id IS NULL",
        "CREATE UNIQUE INDEX IF NOT EXISTS products_id ON products (id)",
      ]);
    },
  },
  {
    id: 5,
    name: "order history",
    up: (c) =>
      run(c, [
        `CREATE TABLE IF NOT EXISTS order_events (
          id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL, created_at TEXT NOT NULL,
          actor_id INTEGER NOT NULL, actor_name TEXT NOT NULL, from_status TEXT NOT NULL, to_status TEXT NOT NULL)`,
        "CREATE INDEX IF NOT EXISTS order_events_order ON order_events (order_id)",
      ]),
  },
];

export async function migrate(client: Client) {
  await client.execute("CREATE TABLE IF NOT EXISTS schema_migrations (id INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL)");
  const done = new Set((await client.execute("SELECT id FROM schema_migrations")).rows.map((r) => Number(r.id)));
  for (const migration of migrations) {
    if (done.has(migration.id)) continue;
    await migration.up(client);
    await client.execute({
      sql: "INSERT OR IGNORE INTO schema_migrations VALUES (?, ?, ?)",
      args: [migration.id, migration.name, new Date().toISOString()],
    });
  }
}

export type Actor = { id: number; name: string };

/** Changes an order's status and records who did it, in one transaction. Does nothing if unchanged. */
export async function changeStatus(client: Client, orderId: number, status: string, actor: Actor) {
  await client.batch(
    [
      {
        sql: `INSERT INTO order_events (order_id, created_at, actor_id, actor_name, from_status, to_status)
              SELECT id, ?, ?, ?, status, ? FROM orders WHERE id = ? AND status <> ?`,
        args: [new Date().toISOString(), actor.id, actor.name, status, orderId, status],
      },
      { sql: "UPDATE orders SET status = ? WHERE id = ?", args: [status, orderId] },
    ],
    "write",
  );
}
