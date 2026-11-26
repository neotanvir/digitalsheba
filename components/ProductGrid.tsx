"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import ProductCard from "./ProductCard";
import { useStore } from "./Store";

const PAGE = 10;

export default function ProductGrid() {
  const { products } = useStore();
  const category = useSearchParams().get("category");
  const [limit, setLimit] = useState(PAGE);
  const list = category ? products.filter((p) => p.categories.includes(category)) : products;

  return (
    <section id="shop" className="wrap">
      <div className="ribbon"><span>{category ?? "ALL PRODUCT"}</span></div>
      {category && <p className="center"><Link href="/#shop" scroll={false}>← Show all products</Link></p>}
      {list.length === 0 && <p className="center muted">No products in this category yet.</p>}
      <div className="grid">
        {list.slice(0, limit).map((p) => <ProductCard key={p.slug} product={p} />)}
      </div>
      {limit < list.length && (
        <p className="center"><button className="btn" onClick={() => setLimit(limit + PAGE)}>Load More Products</button></p>
      )}
    </section>
  );
}
