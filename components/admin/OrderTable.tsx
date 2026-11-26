"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { changeOrderStatus, saveShipping } from "@/app/actions/admin";
import { formatDate } from "@/lib/analytics";
import { ORDER_STATUSES, type Courier, type Order, type OrderEvent } from "@/lib/types";
import { taka, waLink } from "@/lib/utils";
import { StatusBadge } from "./ui";

/** Local Bangladeshi numbers need the country code for WhatsApp. */
const intl = (phone: string) => phone.replace(/\D/g, "").replace(/^0/, "880");

function Shipping({ order, couriers }: { order: Order; couriers: Courier[] }) {
  // Keep a courier that was removed from the list after this order was sent.
  const names = [...new Set([...couriers.map((c) => c.name), ...(order.courier ? [order.courier] : [])])];
  const template = couriers.find((c) => c.name === order.courier)?.trackingUrl;
  const link = template && order.tracking ? template.replace("{code}", encodeURIComponent(order.tracking)) : "";
  const message = [
    `Your order #${order.id} was sent by ${order.courier}.`,
    order.tracking && `Tracking number: ${order.tracking}`,
    link,
  ].filter(Boolean).join(" ");

  return (
    <>
      <h3>Courier</h3>
      {order.address && <p>{order.address}</p>}
      <form action={saveShipping} className="a-shipping" key={`${order.id}|${order.courier}|${order.tracking}`}>
        <input type="hidden" name="id" value={order.id} />
        <select name="courier" defaultValue={order.courier} aria-label="Courier">
          <option value="">Not assigned</option>
          {names.map((name) => <option key={name}>{name}</option>)}
        </select>
        <input name="tracking" defaultValue={order.tracking} maxLength={80} placeholder="Tracking number" aria-label="Tracking number" />
        <button className="btn">Save courier</button>
      </form>
      {order.courier && (
        <p className="a-group">
          {link && <a className="a-link" href={link} target="_blank" rel="noopener noreferrer">Track parcel</a>}
          <a className="a-link" href={waLink(intl(order.phone), message)} target="_blank" rel="noopener noreferrer">Tell customer on WhatsApp</a>
        </p>
      )}
    </>
  );
}

export default function OrderTable({ orders, couriers, events }: { orders: Order[]; couriers: Courier[]; events: OrderEvent[] }) {
  const [openId, setOpenId] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  // Looked up by id so the popup shows the saved status after an update.
  const order = orders.find((o) => o.id === openId);

  useEffect(() => {
    if (order && !dialog.current?.open) dialog.current?.showModal();
  }, [order]);

  if (orders.length === 0) return <p className="a-card a-empty">No orders found.</p>;

  return (
    <>
      <div className="a-card a-table">
        <table>
          <thead>
            <tr><th>Order</th><th>Customer</th><th className="wide">Date</th><th className="num">Total</th><th>Status</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td><button className="a-link" onClick={() => setOpenId(o.id)}>#{o.id}</button></td>
                <td>{o.name}<small>{o.phone}</small></td>
                <td className="wide">{formatDate(o.createdAt, true)}</td>
                <td className="num">{taka(o.total)}</td>
                <td><StatusBadge status={o.status} />{o.courier && <small>{o.courier}</small>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dialog ref={dialog} className="a-modal" onClose={() => setOpenId(null)}>
        {order && (
          <>
            <div className="a-widget-head">
              <h2>Order #{order.id}</h2>
              <button className="a-icon" onClick={() => dialog.current?.close()} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="a-widget-body">
              <p><StatusBadge status={order.status} /> <span className="muted">{formatDate(order.createdAt, true)}</span></p>
              <h3>Customer</h3>
              <p>
                {order.name}<br />
                <a className="a-link" href={waLink(intl(order.phone))} target="_blank" rel="noopener noreferrer">{order.phone} (WhatsApp)</a><br />
                {order.email}
              </p>
              <h3>Items</h3>
              <ul className="a-list">
                {order.items.map((i) => (
                  <li key={i.slug}><span>{i.name} × {i.qty}</span><b>{taka(i.price * i.qty)}</b></li>
                ))}
                <li><b>Total</b><b>{taka(order.total)}</b></li>
              </ul>
              {/* Digital-only orders have no address and need no courier. */}
              {(order.address || order.courier) && <Shipping order={order} couriers={couriers} />}
              <h3>Status</h3>
              <form action={changeOrderStatus} className="a-group">
                <input type="hidden" name="id" value={order.id} />
                <select key={order.status} name="status" defaultValue={order.status} aria-label="Order status">
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <button className="btn">Update status</button>
              </form>
              <h3>History</h3>
              <ul className="a-list">
                {events.filter((e) => e.orderId === order.id).map((e, i) => (
                  <li key={i}>
                    <span>{e.from} → {e.to}<small>{e.actorName} · {formatDate(e.createdAt, true)}</small></span>
                  </li>
                ))}
                {!events.some((e) => e.orderId === order.id) && <li><span className="muted">No status changes yet.</span></li>}
              </ul>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
