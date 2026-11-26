import { ShoppingBag, TrendingUp, Users, Wallet } from "lucide-react";
import Link from "next/link";
import DateRangePicker from "@/components/admin/DateRangePicker";
import { PageHeader, StatCard, StatusBadge, Widget } from "@/components/admin/ui";
import { customersFrom, getRange, inRange, monthlyRevenue, previousRange, productSales, summarise } from "@/lib/analytics";
import { requireAdmin } from "@/lib/auth";
import { allOrders } from "@/lib/db";
import { taka } from "@/lib/utils";

type Props = { searchParams: Promise<{ range?: string; from?: string; to?: string }> };

export default async function Dashboard({ searchParams }: Props) {
  await requireAdmin();
  const range = getRange(await searchParams, "today");
  const orders = await allOrders();

  const current = summarise(orders.filter((o) => inRange(o, range)));
  const before = previousRange(range);
  const previous = before ? summarise(orders.filter((o) => inRange(o, before))) : null;
  const months = monthlyRevenue(orders);
  const max = Math.max(...months.map((m) => m.amount), 1);
  const waiting = orders.filter((o) => o.status === "new");
  const top = productSales(orders).slice(0, 5);
  const customers = customersFrom(orders).slice(0, 5);
  const cards = [
    ["Revenue", "revenue", taka(current.revenue), Wallet, "/admin/reports"],
    ["Orders", "orders", String(current.orders), ShoppingBag, "/admin/orders"],
    ["Avg Order Value", "average", taka(current.average), TrendingUp, "/admin/orders"],
    ["Customers", "customers", String(current.customers), Users, "/admin/customers"],
  ] as const;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={<>Performance for <b>{range.label}</b>. Revenue counts paid and delivered orders.</>}
        action={<DateRangePicker range={range} />}
      />
      <div className="a-stats">
        {cards.map(([label, key, value, icon, href]) => (
          <StatCard key={key} label={label} value={value} icon={icon} href={href} current={current[key]} previous={previous?.[key] ?? null} />
        ))}
      </div>

      <div className="a-columns">
        <div>
          <Widget title="Revenue (last 6 months)" href="/admin/reports">
            <p className="a-big">{taka(months.reduce((sum, m) => sum + m.amount, 0))}</p>
            <div className="a-chart">
              {months.map((m) => (
                <div key={m.label} title={`${m.label}: ${taka(m.amount)}`}>
                  <span><i style={{ height: `${(m.amount / max) * 100}%` }} /></span>
                  <small>{m.label}</small>
                </div>
              ))}
            </div>
          </Widget>
          <Widget title="Recent Orders" href="/admin/orders">
            {orders.length === 0 && <p className="muted">No orders yet.</p>}
            <ul className="a-list">
              {orders.slice(0, 6).map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders?q=%23${o.id}`}><b>#{o.id}</b><small>{o.name}</small></Link>
                  <span className="a-group"><StatusBadge status={o.status} /><b>{taka(o.total)}</b></span>
                </li>
              ))}
            </ul>
          </Widget>
        </div>
        <div>
          <Widget title="Waiting for payment" href="/admin/orders?status=new">
            {waiting.length === 0 && <p className="muted">Nothing waiting.</p>}
            <ul className="a-list">
              {waiting.slice(0, 5).map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders?q=%23${o.id}`}><b>#{o.id} {o.name}</b><small>{o.phone}</small></Link>
                  <b>{taka(o.total)}</b>
                </li>
              ))}
            </ul>
          </Widget>
          <Widget title="Top products" href="/admin/reports">
            {top.length === 0 && <p className="muted">No paid sales yet.</p>}
            <ul className="a-list">
              {top.map((p) => <li key={p.slug}><span>{p.name}<small>{p.qty} sold</small></span><b>{taka(p.revenue)}</b></li>)}
            </ul>
          </Widget>
          <Widget title="Recent customers" href="/admin/customers">
            {customers.length === 0 && <p className="muted">No customers yet.</p>}
            <ul className="a-list">
              {customers.map((c) => <li key={c.phone}><span>{c.name}<small>{c.email}</small></span></li>)}
            </ul>
          </Widget>
        </div>
      </div>
    </>
  );
}
