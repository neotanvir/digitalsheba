import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAllProducts } from "@/lib/db";
import { taka } from "@/lib/utils";

export default async function Products() {
  await requireAdmin();
  const products = await getAllProducts();
  return (
    <>
      <div className="row">
        <h1>Products</h1>
        <Link className="btn" href="/admin/products/new">+ Add product</Link>
      </div>
      <div className="table-scroll box">
        <table>
          <thead><tr><th>Name</th><th>Categories</th><th>Price</th><th>State</th><th /></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.slug}>
                <td><Link className="link" href={`/admin/products/${p.slug}`}>{p.name}</Link></td>
                <td>{p.categories.join(", ")}</td>
                <td>{taka(p.price)} <del className="muted">{taka(p.oldPrice)}</del></td>
                <td>{p.hidden ? "Hidden" : "Live"}{p.special && " · Today Special"}</td>
                <td>{!p.hidden && <a className="link" href={`/step/${p.slug}`} target="_blank">View ↗</a>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && <p className="muted">No products yet.</p>}
      </div>
    </>
  );
}
