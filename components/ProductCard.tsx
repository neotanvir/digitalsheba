"use client";

import Link from "next/link";
import { discount, type ProductCard as Card } from "@/lib/types";
import { taka } from "@/lib/utils";
import Cover from "./Cover";
import { useStore } from "./Store";

export default function ProductCard({ product }: { product: Card }) {
  const { settings, add, wishlist, toggleWish } = useStore();
  const wished = wishlist.includes(product.slug);
  const href = `/step/${product.slug}`;

  return (
    <article className="card">
      <div className="card-media">
        <Link href={href}><Cover product={product} brand={settings.name} width={400} /></Link>
        {discount(product) > 0 && <span className="sale">-{discount(product)}%</span>}
        <div className="card-actions">
          <button onClick={() => toggleWish(product.slug)} aria-pressed={wished} aria-label="Add to wishlist">
            {wished ? "♥" : "♡"}
          </button>
          <button onClick={() => add(product.slug)} aria-label="Add to cart">🛒</button>
        </div>
      </div>
      <h3><Link href={href}>{product.name}</Link></h3>
      <p className="cats">{product.categories.join(", ")}</p>
      <p className="price">{product.oldPrice > product.price && <del>{taka(product.oldPrice)}</del>} <ins>{taka(product.price)}</ins></p>
      <Link href={href} className="btn block">অর্ডার করতে এখানে ক্লিক করুন</Link>
    </article>
  );
}
