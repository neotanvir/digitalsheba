import { changeOrderStatus } from "@/app/actions/admin";
import { ORDER_STATUSES, type Order } from "@/lib/types";
import { taka, waLink } from "@/lib/utils";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" });

/** Local Bangladeshi numbers need the country code for WhatsApp. */
const intl = (phone: string) => phone.replace(/\D/g, "").replace(/^0/, "880");

export default function OrderTable({ orders }: { orders: Order[] }) {
  if (orders.length === 0) return <p className="muted box">No orders yet.</p>;
  return (
    <div className="table-scroll box">
      <table>
        <thead>
          <tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td><b>#{o.id}</b><br /><span className="muted">{when(o.createdAt)}</span></td>
              <td>
                {o.name}<br />
                <a className="link" href={waLink(intl(o.phone))} target="_blank" rel="noopener noreferrer">{o.phone}</a><br />
                <span className="muted">{o.email}</span>
              </td>
              <td>{o.items.map((i) => <div key={i.slug}>{i.name} × {i.qty}</div>)}</td>
              <td>{taka(o.total)}</td>
              <td>
                <form action={changeOrderStatus} className="inline">
                  <input type="hidden" name="id" value={o.id} />
                  {/* The key resets the field when the saved status changes. */}
                  <select key={o.status} name="status" defaultValue={o.status} aria-label={`Status of order ${o.id}`} className={`status ${o.status}`}>
                    {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button className="btn small">Save</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
