import { createClient } from "@libsql/client";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { pathToFileURL } from "node:url";
import { changeStatus, migrate, migrations } from "../lib/migrations.ts";

const dir = mkdtempSync(path.join(tmpdir(), "store-test-"));
const clients: ReturnType<typeof createClient>[] = [];
const open = (name: string) => {
  const client = createClient({ url: pathToFileURL(path.join(dir, name)).href });
  clients.push(client);
  return client;
};
after(() => {
  clients.forEach((c) => c.close());
  // Windows can keep the file locked briefly after closing.
  try {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  } catch {}
});

test("upgrades a first-release database without losing rows", async () => {
  const db = open("old.db");
  await db.batch(
    [
      "CREATE TABLE products (slug TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL)",
      "CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
      "CREATE TABLE orders (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, items TEXT NOT NULL, total INTEGER NOT NULL, status TEXT NOT NULL)",
      "INSERT INTO products VALUES ('one', 0, '{}'), ('two', 1, '{}')",
      "INSERT INTO orders (created_at, name, email, phone, items, total, status) VALUES ('2026-01-01', 'A', 'a@example.test', '017', '[]', 10, 'new')",
    ],
    "write",
  );

  await migrate(db);
  const first = (await db.execute("SELECT id FROM products ORDER BY slug")).rows.map((r) => String(r.id));
  assert.equal(first.length, 2);
  assert.ok(first.every((id) => /^[a-f0-9]{32}$/.test(id)));
  assert.notEqual(first[0], first[1]);
  assert.equal((await db.execute("SELECT address FROM orders")).rows[0].address, "");

  // Running again changes nothing, ids included.
  await migrate(db);
  assert.deepEqual((await db.execute("SELECT id FROM products ORDER BY slug")).rows.map((r) => String(r.id)), first);
  assert.equal((await db.execute("SELECT * FROM schema_migrations")).rows.length, migrations.length);
});

test("records each real status change once, with who made it", async () => {
  const db = open("status.db");
  await migrate(db);
  await db.execute("INSERT INTO orders (created_at, name, email, phone, items, total, status) VALUES ('2026-01-01', 'A', 'a@example.test', '017', '[]', 10, 'new')");
  const actor = { id: 3, name: "Manager" };

  await changeStatus(db, 1, "paid", actor);
  await changeStatus(db, 1, "paid", actor); // unchanged: no new record
  await changeStatus(db, 99, "paid", actor); // no such order
  await changeStatus(db, 1, "delivered", { id: 0, name: "Owner" });

  const events = (await db.execute("SELECT * FROM order_events ORDER BY id")).rows;
  assert.deepEqual(
    events.map((e) => [Number(e.order_id), e.from_status, e.to_status, e.actor_name]),
    [[1, "new", "paid", "Manager"], [1, "paid", "delivered", "Owner"]],
  );
  assert.equal((await db.execute("SELECT status FROM orders")).rows[0].status, "delivered");
});
