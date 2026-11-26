"use client";

import { Trash2 } from "lucide-react";
import { startTransition, useActionState, type FormEvent } from "react";
import { removeCourier, saveCourier } from "@/app/actions/admin";
import type { Courier } from "@/lib/types";

function CourierForm({ courier }: { courier?: Courier }) {
  const [state, action, pending] = useActionState(saveCourier, {});

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    startTransition(() => action(data));
    if (!courier) form.reset();
  }

  return (
    <form onSubmit={submit} className="a-category">
      <input type="hidden" name="id" value={courier?.id ?? ""} />
      <input name="name" defaultValue={courier?.name} required maxLength={60} placeholder="Courier name" aria-label="Courier name" />
      <input name="trackingUrl" defaultValue={courier?.trackingUrl} maxLength={300} placeholder="Tracking link (optional)" aria-label="Tracking link" />
      <button className="btn" disabled={pending}>{courier ? "Save" : "Add"}</button>
      {courier && (
        <button
          type="button"
          className="a-icon"
          aria-label={`Delete ${courier.name}`}
          onClick={() => {
            if (confirm(`Delete "${courier.name}"? Past orders keep the name.`)) startTransition(() => removeCourier(courier.id));
          }}
        >
          <Trash2 size={16} />
        </button>
      )}
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}

export default function CouriersManager({ couriers }: { couriers: Courier[] }) {
  return (
    <>
      <div className="a-card a-pad">
        <h2>Add a courier</h2>
        <CourierForm />
        <p className="muted">In a tracking link, write {"{code}"} where the tracking number goes.</p>
      </div>
      <div className="a-card a-pad">
        <h2>Your couriers</h2>
        {couriers.length === 0 && <p className="muted">No couriers yet.</p>}
        {couriers.map((c) => <CourierForm key={`${c.id}|${c.name}|${c.trackingUrl}`} courier={c} />)}
      </div>
    </>
  );
}
