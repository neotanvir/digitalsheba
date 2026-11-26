"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { placeOrder } from "@/app/actions/order";
import type { ProductCard } from "@/lib/types";
import { taka, waLink } from "@/lib/utils";

type Line = { product: Pick<ProductCard, "slug" | "name" | "price" | "physical">; qty: number };
export type Placed = { id: number; url: string };

export function OrderPlaced({ id, url }: Placed) {
  return (
    <div className="checkout center">
      <h1>Order #{id} received</h1>
      {url ? (
        <>
          <p>One more step: send it to us on WhatsApp.</p>
          <a className="btn big" href={url}>Open WhatsApp</a>
        </>
      ) : (
        <p>We will contact you shortly.</p>
      )}
    </div>
  );
}

type Props = { lines: Line[]; whatsapp: string; onPlaced?: (order: Placed) => void };

export default function CheckoutForm({ lines, whatsapp, onPlaced }: Props) {
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const total = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);

  const needsAddress = lines.some((l) => l.product.physical);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setSending(true);
    setError("");
    try {
      const result = await placeOrder({
        name: String(data.get("name")),
        email: String(data.get("email")),
        phone: String(data.get("phone")),
        address: String(data.get("address") ?? ""),
        items: lines.map((l) => ({ slug: l.product.slug, qty: l.qty })),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const url = whatsapp ? waLink(whatsapp, result.message) : "";
      const order = { id: result.id, url };
      if (onPlaced) onPlaced(order);
      else setPlaced(order);
      if (url) window.location.href = url;
    } catch {
      setError("Could not place the order. Please check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  if (placed) return <OrderPlaced {...placed} />;

  return (
    <div className="checkout">
      <h1 className="checkout-banner">নিচের ফর্মটি পূরণ করে অর্ডার প্লেস করুন</h1>
      <form onSubmit={submit}>
        <div className="panel">
          <h2>Billing details</h2>
          <label>আপনার নাম *<input name="name" required maxLength={100} autoComplete="name" /></label>
          <label>ই-মেইল *<input name="email" type="email" required maxLength={150} autoComplete="email" /></label>
          <label>ফোন নম্বর *<input name="phone" type="tel" required autoComplete="tel" pattern="[0-9+ \-]{11,17}" /></label>
          {needsAddress && (
            <label>ডেলিভারি ঠিকানা *<textarea name="address" required minLength={10} maxLength={300} rows={3} autoComplete="street-address" /></label>
          )}
        </div>
        <div className="panel">
          <h2>Your order</h2>
          <table>
            <thead><tr><th>Product</th><th>Subtotal</th></tr></thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.product.slug}><td>{l.product.name} × {l.qty}</td><td>{taka(l.product.price * l.qty)}</td></tr>
              ))}
            </tbody>
            <tfoot><tr><th>Total</th><th>{taka(total)}</th></tr></tfoot>
          </table>
          <p className="muted">
            Your order opens in WhatsApp. Press send there and we will reply with payment instructions.
          </p>
          <p className="muted">By ordering you agree to our <Link href="/privacy-policy">Privacy Policy</Link>.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn block big" disabled={sending}>{sending ? "Placing order…" : `Place Order ${taka(total)}`}</button>
        </div>
      </form>
    </div>
  );
}
