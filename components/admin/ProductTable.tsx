"use client";

import { ExternalLink, Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { bulkProducts } from "@/app/actions/admin";
import { discount, type Product } from "@/lib/types";
import { taka } from "@/lib/utils";
import Cover from "../Cover";
import { Badge } from "./ui";

export default function ProductTable({ products, brand }: { products: Product[]; brand: string }) {
  const [selected, setSelected] = useState<string[]>([]);
  // Ignore selections that are no longer on this page.
  const chosen = selected.filter((slug) => products.some((p) => p.slug === slug));
  const all = products.length > 0 && chosen.length === products.length;

  async function run(action: "show" | "hide" | "delete") {
    if (action === "delete" && !confirm(`Delete ${chosen.length} product(s)? This cannot be undone.`)) return;
    await bulkProducts(action, chosen);
    setSelected([]);
  }

  return (
    <>
      {chosen.length > 0 && (
        <div className="a-bulk">
          <b>{chosen.length} selected</b>
          <button onClick={() => run("show")}>Show on store</button>
          <button onClick={() => run("hide")}>Hide</button>
          <button className="down" onClick={() => run("delete")}>Delete</button>
        </div>
      )}
      <div className="a-card a-table">
        <table>
          <thead>
            <tr>
              <th>
                <input type="checkbox" checked={all} aria-label="Select all products on this page"
                  onChange={() => setSelected(all ? [] : products.map((p) => p.slug))} />
              </th>
              <th>Product</th><th className="wide">Category</th><th className="num">Price</th><th>Status</th><th />
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.slug}>
                <td>
                  <input type="checkbox" checked={chosen.includes(p.slug)} aria-label={`Select ${p.name}`}
                    onChange={() => setSelected(chosen.includes(p.slug) ? chosen.filter((s) => s !== p.slug) : [...chosen, p.slug])} />
                </td>
                <td>
                  <span className="a-product">
                    <span className="a-thumb"><Cover product={p} brand={brand} width={80} /></span>
                    <Link href={`/admin/products/${p.slug}`}>{p.name}<small>/step/{p.slug}</small></Link>
                  </span>
                </td>
                <td className="wide">{p.categories.join(", ") || "—"}</td>
                <td className="num">{taka(p.price)}{discount(p) > 0 && <small>-{discount(p)}%</small>}</td>
                <td>
                  <Badge tone={p.hidden ? "gray" : "green"}>{p.hidden ? "Hidden" : "Live"}</Badge>
                  {p.special && <> <Badge tone="amber">Special</Badge></>}
                </td>
                <td>
                  <span className="a-group">
                    <Link className="a-icon" href={`/admin/products/${p.slug}`} aria-label={`Edit ${p.name}`}><Pencil size={16} /></Link>
                    {!p.hidden && <a className="a-icon" href={`/step/${p.slug}`} target="_blank" aria-label={`View ${p.name}`}><ExternalLink size={16} /></a>}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
