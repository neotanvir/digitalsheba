import { Plus } from "lucide-react";
import Link from "next/link";
import ProductTable from "@/components/admin/ProductTable";
import { PageHeader, Pagination, paginate } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getAllProducts, getSettings } from "@/lib/db";

type Props = { searchParams: Promise<{ q?: string; category?: string; status?: string; page?: string }> };

export default async function Products({ searchParams }: Props) {
  await requireAdmin();
  const query = await searchParams;
  const [products, settings] = await Promise.all([getAllProducts(), getSettings()]);
  const q = (query.q ?? "").trim().toLowerCase();
  const rows = products.filter(
    (p) =>
      `${p.name} ${p.slug}`.toLowerCase().includes(q) &&
      (!query.category || p.categories.includes(query.category)) &&
      (!query.status || (query.status === "hidden") === !!p.hidden),
  );
  const view = paginate(rows, query.page);

  return (
    <>
      <PageHeader
        title="Products"
        description={`${products.length} in your catalogue.`}
        action={<Link className="btn a-group" href="/admin/products/new"><Plus size={16} />Add product</Link>}
      />
      <form className="a-filters" action="/admin/products" key={`${query.q}${query.category}${query.status}`}>
        <input type="search" name="q" defaultValue={query.q} placeholder="Search products…" aria-label="Search products" />
        <select name="status" defaultValue={query.status ?? ""} aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="live">Live</option>
          <option value="hidden">Hidden</option>
        </select>
        <select name="category" defaultValue={query.category ?? ""} aria-label="Filter by category">
          <option value="">All categories</option>
          {settings.categories.map((c) => <option key={c.name}>{c.name}</option>)}
        </select>
        <button className="btn">Filter</button>
      </form>
      {view.total === 0 ? <p className="a-card a-empty">No products found.</p> : <ProductTable products={view.rows} brand={settings.name} />}
      <Pagination {...view} path="/admin/products" query={query} />
    </>
  );
}
