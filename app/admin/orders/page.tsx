import Link from "next/link";
import OrderTable from "@/components/admin/OrderTable";
import { requireAdmin } from "@/lib/auth";
import { listOrders } from "@/lib/db";
import { ORDER_STATUSES } from "@/lib/types";

const PAGE = 30;
type Props = { searchParams: Promise<{ status?: string; page?: string }> };

export default async function Orders({ searchParams }: Props) {
  await requireAdmin();
  const query = await searchParams;
  const status = ORDER_STATUSES.find((s) => s === query.status);
  const page = Math.max(1, Math.floor(Number(query.page)) || 1);
  // One extra row tells whether there is a next page.
  const rows = await listOrders({ status, limit: PAGE + 1, offset: (page - 1) * PAGE });
  const href = (s?: string, p = 1) => `/admin/orders?${new URLSearchParams({ ...(s && { status: s }), page: String(p) })}`;

  return (
    <>
      <h1>Orders</h1>
      <div className="tabs">
        <Link href={href()} aria-current={!status}>all</Link>
        {ORDER_STATUSES.map((s) => <Link key={s} href={href(s)} aria-current={status === s}>{s}</Link>)}
      </div>
      <OrderTable orders={rows.slice(0, PAGE)} />
      <div className="row">
        {page > 1 ? <Link className="link" href={href(status, page - 1)}>← Newer</Link> : <span />}
        {rows.length > PAGE && <Link className="link" href={href(status, page + 1)}>Older →</Link>}
      </div>
    </>
  );
}
