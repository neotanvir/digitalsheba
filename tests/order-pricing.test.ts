import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_QTY, priceOrder } from "../lib/order-pricing.ts";

const catalogue = [
  { id: "a1", slug: "ebook", name: "Ebook", price: 99 },
  { id: "b2", slug: "book", name: "Printed Book", price: 350, physical: true },
];

test("prices come from the catalogue, not from the request", () => {
  const order = priceOrder(catalogue, [{ slug: "ebook", qty: 2, price: 1, name: "Free" }]);
  assert.equal(order.total, 198);
  assert.deepEqual(order.items, [{ productId: "a1", slug: "ebook", name: "Ebook", price: 99, qty: 2 }]);
  assert.equal(order.needsAddress, false);
});

test("a mixed cart needs an address", () => {
  const order = priceOrder(catalogue, [{ slug: "ebook", qty: 1 }, { slug: "book", qty: 1 }]);
  assert.equal(order.total, 449);
  assert.equal(order.needsAddress, true);
});

test("unknown products and invalid quantities are dropped", () => {
  const order = priceOrder(catalogue, [
    { slug: "missing", qty: 1 },
    { slug: "ebook", qty: -5 },
    { slug: "ebook", qty: "abc" },
    { slug: "book", qty: 0 },
    null,
  ]);
  assert.deepEqual(order.items, []);
  assert.equal(order.total, 0);
  assert.equal(order.needsAddress, false);
});

test("repeated lines are combined and quantity is capped", () => {
  const order = priceOrder(catalogue, [{ slug: "ebook", qty: 15 }, { slug: "ebook", qty: 15.9 }]);
  assert.equal(order.items.length, 1);
  assert.equal(order.items[0].qty, MAX_QTY);
});

test("a request that is not a list gives an empty order", () => {
  assert.equal(priceOrder(catalogue, "ebook").items.length, 0);
  assert.equal(priceOrder(catalogue, undefined).total, 0);
});
