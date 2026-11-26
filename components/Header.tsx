"use client";

import Link from "next/link";
import { useState } from "react";
import { taka } from "@/lib/utils";
import Brand from "./Brand";
import { cartLines, useStore } from "./Store";

const links = [
  ["Home", "/"],
  ["Shop", "/#shop"],
  ["Our Services", "/#services"],
  ["Privacy Policy", "/privacy-policy"],
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { products, settings, cart, count, cartOpen, setCartOpen, remove } = useStore();
  const lines = cartLines(cart, products);
  const total = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
  const close = () => {
    setMenuOpen(false);
    setCartOpen(false);
  };

  return (
    <>
      <header className="header">
        <button className="menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">☰</button>
        <Link href="/" className="logo"><Brand settings={settings} /></Link>
        <button className="cart-btn" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${count} items`}>
          🛒<span>{count}</span>
        </button>
      </header>

      {(menuOpen || cartOpen) && <div className="overlay" onClick={close} />}

      <aside className={`drawer left ${menuOpen ? "open" : ""}`} inert={!menuOpen}>
        <button className="drawer-close" onClick={close}>✕ Close</button>
        <nav>
          {links.map(([label, href]) => (
            <Link key={href} href={href} onClick={close}>{label}</Link>
          ))}
          <h4>Categories</h4>
          {settings.categories.map((c) => (
            <Link key={c.name} href={`/?category=${encodeURIComponent(c.name)}#shop`} onClick={close}>{c.name}</Link>
          ))}
        </nav>
      </aside>

      <aside className={`drawer right ${cartOpen ? "open" : ""}`} inert={!cartOpen}>
        <button className="drawer-close" onClick={close}>✕ Close</button>
        <h3>Shopping cart</h3>
        {lines.length === 0 ? (
          <p className="muted">No products in the cart.</p>
        ) : (
          <>
            <ul className="cart-list">
              {lines.map(({ product, qty }) => (
                <li key={product.slug}>
                  <div>
                    <b>{product.name}</b>
                    <span>{qty} × {taka(product.price)}</span>
                  </div>
                  <button onClick={() => remove(product.slug)} aria-label={`Remove ${product.name}`}>✕</button>
                </li>
              ))}
            </ul>
            <p className="cart-total"><span>Subtotal</span><b>{taka(total)}</b></p>
            <Link href="/checkout" className="btn block" onClick={close}>Checkout</Link>
          </>
        )}
      </aside>
    </>
  );
}
