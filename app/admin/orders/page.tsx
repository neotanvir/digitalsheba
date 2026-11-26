import OrderTable from "@/components/admin/OrderTable";
import { PageHeader, Pagination, paginate } from "@/components/admin/ui";
import { phoneKey } from "@/lib/analytics";
import { requireAdmin } from "@/lib/auth";
import { allOrders, getCouriers, orderEvents } from "@/lib/db";
import { ORDER_STATUSES } from "@/lib/types";

type Props = { searchParams: Promise<{ q?: string; status?: string; page?: string }> };

export default async function Orders({ searchParams }: Props) {
  await requireAdmin();
  const query = await searchParams;
  const q = (query.q ?? "").trim().toLowerCase();
  const digits = /^[0-9+ -]{4,}$/.test(q) ? phoneKey(q) : "";
  const rows = (await allOrders()).filter((o) => {
    if (query.status && o.status !== query.status) return false;
    if (!q) return true;
    if (q.startsWith("#")) return `#${o.id}` === q;
    return (
      String(o.id) === q ||
      o.tracking.toLowerCase() === q ||
      `${o.name} ${o.email}`.toLowerCase().includes(q) ||
      (!!digits && phoneKey(o.phone).includes(digits))
    );
  });
  const view = paginate(rows, query.page);

  return (
    <>
      <PageHeader title="Orders" description="Open an order number to see details and change its status." />
      <form className="a-filters" action="/admin/orders" key={`${query.q}${query.status}`}>
        <input type="search" name="q" defaultValue={query.q} placeholder="Search order, name, phone, tracking…" aria-label="Search orders" />
        <select name="status" defaultValue={query.status ?? ""} aria-label="Filter by status">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="btn">Filter</button>
      </form>
      <OrderTable orders={view.rows} couriers={await getCouriers()} events={await orderEvents(view.rows.map((o) => o.id))} />
      <Pagination {...view} path="/admin/orders" query={query} />
    </>
  );
}
