import Link from "next/link";
import OrderTable from "@/components/admin/OrderTable";
import { requireAdmin } from "@/lib/auth";
import { getAllProducts, listOrders, orderStats } from "@/lib/db";
import { taka } from "@/lib/utils";

export default async function Overview() {
  await requireAdmin();
  const [stats, recent, products] = await Promise.all([orderStats(), listOrders({ limit: 8 }), getAllProducts()]);
  const count = (s: keyof typeof stats) => stats[s]?.count ?? 0;
  const cards = [
    ["New orders", String(count("new"))],
    ["Revenue (paid + delivered)", taka((stats.paid?.total ?? 0) + (stats.delivered?.total ?? 0))],
    ["All orders", String(count("new") + count("paid") + count("delivered") + count("cancelled"))],
    ["Live products", String(products.filter((p) => !p.hidden).length)],
  ];

  return (
    <>
      <h1>Overview</h1>
      <div className="stats">
        {cards.map(([label, value]) => <div className="box" key={label}><span className="muted">{label}</span><b>{value}</b></div>)}
      </div>
      <div className="row"><h2>Recent orders</h2><Link className="link" href="/admin/orders">All orders</Link></div>
      <OrderTable orders={recent} />
    </>
  );
}
