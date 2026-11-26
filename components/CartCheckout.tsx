"use client";

import Link from "next/link";
import { useState } from "react";
import CheckoutForm, { OrderPlaced, type Placed } from "./CheckoutForm";
import { cartLines, useStore } from "./Store";

export default function CartCheckout() {
  const { products, settings, cart, ready, clear } = useStore();
  const [placed, setPlaced] = useState<Placed | null>(null);

  if (placed) return <OrderPlaced {...placed} />;
  if (!ready) return <div className="checkout" />;
  const lines = cartLines(cart, products);
  if (lines.length === 0) {
    return (
      <div className="checkout center">
        <p>Your cart is empty.</p>
        <Link href="/#shop" className="btn">Browse products</Link>
      </div>
    );
  }
  return (
    <CheckoutForm
      lines={lines}
      whatsapp={settings.whatsapp}
      onPlaced={(order) => {
        setPlaced(order);
        clear();
      }}
    />
  );
}
