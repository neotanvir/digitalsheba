import Link from "next/link";
import { PageHeader, Pagination, paginate } from "@/components/admin/ui";
import { customersFrom, formatDate } from "@/lib/analytics";
import { requireAdmin } from "@/lib/auth";
import { allOrders } from "@/lib/db";
import { taka } from "@/lib/utils";

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export default async function Customers({ searchParams }: Props) {
  await requireAdmin();
  const query = await searchParams;
  const q = (query.q ?? "").trim().toLowerCase();
  const rows = customersFrom(await allOrders()).filter((c) => `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(q));
  const view = paginate(rows, query.page);

  return (
    <>
      <PageHeader title="Customers" description="Everyone who has ordered, grouped by phone number." />
      <form className="a-filters" action="/admin/customers" key={query.q}>
        <input type="search" name="q" defaultValue={query.q} placeholder="Search customers…" aria-label="Search customers" />
        <button className="btn">Search</button>
      </form>
      {view.total === 0 ? (
        <p className="a-card a-empty">No customers found.</p>
      ) : (
        <div className="a-card a-table">
          <table>
            <thead>
              <tr><th>Customer</th><th>Phone</th><th className="num">Orders</th><th className="num">Paid</th><th className="wide">Last order</th></tr>
            </thead>
            <tbody>
              {view.rows.map((c) => (
                <tr key={c.phone}>
                  <td>{c.name}<small>{c.email}</small></td>
                  <td><Link className="a-link" href={`/admin/orders?q=${encodeURIComponent(c.phone)}`}>{c.phone}</Link></td>
                  <td className="num">{c.orders}</td>
                  <td className="num">{taka(c.spent)}</td>
                  <td className="wide">{formatDate(c.last)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination {...view} path="/admin/customers" query={query} />
    </>
  );
}
