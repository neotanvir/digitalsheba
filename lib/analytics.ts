import type { Order } from "./types";

// Bangladesh time is UTC+6 all year.
const OFFSET = 6 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

export const PRESETS = [
  ["today", "Today"],
  ["yesterday", "Yesterday"],
  ["7d", "Last 7 days"],
  ["30d", "Last 30 days"],
  ["month", "This month"],
  ["all", "All time"],
] as const;

export type Range = { preset: string; label: string; start: number; end: number; from: string; to: string };

const dayStart = (ms: number) => Math.floor((ms + OFFSET) / DAY) * DAY - OFFSET;
export const dayKey = (ms: number) => new Date(ms + OFFSET).toISOString().slice(0, 10);
const parseDay = (value?: string) => {
  const ms = /^\d{4}-\d{2}-\d{2}$/.test(value ?? "") ? Date.parse(`${value}T00:00:00Z`) : NaN;
  return Number.isNaN(ms) ? null : ms - OFFSET;
};

export function getRange(query: { range?: string; from?: string; to?: string }, fallback = "30d"): Range {
  const today = dayStart(Date.now());
  const tomorrow = today + DAY;
  const make = (preset: string, label: string, start: number, end: number): Range => ({
    preset,
    label,
    start,
    end,
    from: dayKey(start || today),
    to: dayKey(end - 1),
  });

  if (query.range === "custom") {
    const from = parseDay(query.from);
    const to = parseDay(query.to);
    if (from !== null && to !== null && from <= to) return make("custom", `${query.from} to ${query.to}`, from, to + DAY);
  }
  const preset = PRESETS.find(([value]) => value === query.range)?.[0] ?? fallback;
  const label = PRESETS.find(([value]) => value === preset)![1];
  const month = new Date(today + OFFSET);
  const starts: Record<string, number> = {
    today,
    yesterday: today - DAY,
    "7d": today - 6 * DAY,
    "30d": today - 29 * DAY,
    month: Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1) - OFFSET,
    all: 0,
  };
  return make(preset, label, starts[preset], preset === "yesterday" ? today : tomorrow);
}

/** The period of equal length just before this one; none for "all time". */
export const previousRange = (r: Range) => (r.start ? { start: r.start - (r.end - r.start), end: r.start } : null);

export const inRange = (o: Order, r: { start: number; end: number }) => {
  const at = Date.parse(o.createdAt);
  return at >= r.start && at < r.end;
};

export const isPaid = (o: Order) => o.status === "paid" || o.status === "delivered";

/** Local and international spellings of a number count as one customer. */
export const phoneKey = (phone: string) => phone.replace(/\D/g, "").replace(/^88(?=0)/, "");

export function summarise(orders: Order[]) {
  const live = orders.filter((o) => o.status !== "cancelled");
  const paid = live.filter(isPaid);
  const revenue = paid.reduce((sum, o) => sum + o.total, 0);
  return {
    revenue,
    orders: live.length,
    average: paid.length ? Math.round(revenue / paid.length) : 0,
    customers: new Set(live.map((o) => phoneKey(o.phone))).size,
  };
}

export function monthlyRevenue(orders: Order[], months = 6) {
  const now = new Date(Date.now() + OFFSET);
  return Array.from({ length: months }, (_, i) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1 - i), 1));
    const key = date.toISOString().slice(0, 7);
    const amount = orders
      .filter((o) => isPaid(o) && dayKey(Date.parse(o.createdAt)).startsWith(key))
      .reduce((sum, o) => sum + o.total, 0);
    return { label: date.toLocaleString("en-GB", { month: "short", timeZone: "UTC" }), amount };
  });
}

export function productSales(orders: Order[]) {
  const sales = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const o of orders.filter(isPaid)) {
    for (const item of o.items) {
      const key = item.productId ?? item.slug;
      const row = sales.get(key) ?? { name: item.name, qty: 0, revenue: 0 };
      row.qty += item.qty;
      row.revenue += item.qty * item.price;
      sales.set(key, row);
    }
  }
  return [...sales.entries()].map(([key, row]) => ({ key, ...row })).sort((a, b) => b.revenue - a.revenue);
}

/** Orders must be newest first, so the first one seen carries the latest details. */
export function customersFrom(orders: Order[]) {
  const map = new Map<string, { phone: string; name: string; email: string; orders: number; spent: number; last: string }>();
  for (const o of orders) {
    const key = phoneKey(o.phone);
    const row = map.get(key) ?? { phone: o.phone, name: o.name, email: o.email, orders: 0, spent: 0, last: o.createdAt };
    row.orders += 1;
    if (isPaid(o)) row.spent += o.total;
    map.set(key, row);
  }
  return [...map.values()];
}

export const formatDate = (iso: string, time = false) =>
  new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: time ? "short" : undefined, timeZone: "Asia/Dhaka" });
