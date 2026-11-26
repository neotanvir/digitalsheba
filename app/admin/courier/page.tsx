import Link from "next/link";
import CouriersManager from "@/components/admin/CouriersManager";
import { PageHeader, StatusBadge, Widget } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { allOrders, getCouriers } from "@/lib/db";

export default async function CourierPage() {
  await requireAdmin();
  const [couriers, orders] = await Promise.all([getCouriers(), allOrders()]);
  const waiting = orders.filter((o) => o.address && !o.courier && (o.status === "new" || o.status === "paid"));

  return (
    <>
      <PageHeader title="Courier" description="Your delivery partners. Assign one to an order from the Orders page." />
      <Widget title={`Waiting to ship (${waiting.length})`}>
        {waiting.length === 0 && <p className="muted">No parcels waiting.</p>}
        <ul className="a-list">
          {waiting.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders?q=%23${o.id}`}><b>#{o.id} {o.name}</b><small>{o.address}</small></Link>
              <StatusBadge status={o.status} />
            </li>
          ))}
        </ul>
      </Widget>
      <CouriersManager couriers={couriers} />
    </>
  );
}
