import DateRangePicker from "@/components/admin/DateRangePicker";
import { PageHeader, StatusBadge, Widget } from "@/components/admin/ui";
import { getRange, inRange, productSales, summarise } from "@/lib/analytics";
import { requireAdmin } from "@/lib/auth";
import { allOrders } from "@/lib/db";
import { ORDER_STATUSES } from "@/lib/types";
import { taka } from "@/lib/utils";

type Props = { searchParams: Promise<{ range?: string; from?: string; to?: string }> };

export default async function Reports({ searchParams }: Props) {
  await requireAdmin();
  const range = getRange(await searchParams);
  const orders = (await allOrders()).filter((o) => inRange(o, range));
  const total = summarise(orders);
  const sales = productSales(orders);

  return (
    <>
      <PageHeader
        title="Reports"
        description={`${range.label}: ${taka(total.revenue)} from ${total.orders} orders.`}
        action={<DateRangePicker range={range} />}
      />
      <div className="a-columns">
        <div>
          <Widget title="Sales by product (paid and delivered)">
            {sales.length === 0 && <p className="muted">No paid sales in this period.</p>}
            <ul className="a-list">
              {sales.map((p) => <li key={p.slug}><span>{p.name}<small>{p.qty} sold</small></span><b>{taka(p.revenue)}</b></li>)}
            </ul>
          </Widget>
        </div>
        <div>
          <Widget title="Orders by status">
            <ul className="a-list">
              {ORDER_STATUSES.map((s) => {
                const rows = orders.filter((o) => o.status === s);
                return (
                  <li key={s}>
                    <span className="a-group"><StatusBadge status={s} />{rows.length}</span>
                    <b>{taka(rows.reduce((sum, o) => sum + o.total, 0))}</b>
                  </li>
                );
              })}
            </ul>
          </Widget>
        </div>
      </div>
    </>
  );
}
