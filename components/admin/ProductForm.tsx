"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { removeProduct, saveProduct } from "@/app/actions/admin";
import { getLanding, type Product } from "@/lib/types";

type Props = { product?: Product; categories: string[]; uploads: boolean };

const blank: Product = { slug: "", name: "", categories: [], price: 0, oldPrice: 0, color: "#e62f24" };

export default function ProductForm({ product, categories, uploads }: Props) {
  const [state, action, pending] = useActionState(saveProduct, {});
  const [custom, setCustom] = useState(!!product?.landing);
  const p = product ?? blank;
  const l = getLanding(p);
  // Keep categories the product has even if they were removed from settings.
  const options = [...new Set([...categories, ...p.categories])];

  // Submitting by hand stops React from clearing the fields when saving fails.
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  }

  const input = (name: string, label: string, value: string) => (
    <label>{label}<input name={`landing.${name}`} defaultValue={value} /></label>
  );
  const area = (name: string, label: string, value: string[]) => (
    <label>{label} <small>(one per line)</small><textarea name={`landing.${name}`} rows={4} defaultValue={value.join("\n")} /></label>
  );

  return (
    <>
      <form onSubmit={submit}>
        <input type="hidden" name="original" value={product?.slug ?? ""} />
        <fieldset className="box">
          <legend>Product</legend>
          <label>Name<input name="name" required defaultValue={p.name} /></label>
          <label>
            Link name <small>(/step/…{product ? ", fixed" : ", cannot be changed later"})</small>
            <input name="slug" required disabled={!!product} defaultValue={p.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="my-ebook" />
          </label>
          <div className="cols">
            <label>Price (৳)<input name="price" type="number" min="0" step="1" required defaultValue={product ? p.price : ""} /></label>
            <label>Old price (৳)<input name="oldPrice" type="number" min="0" step="1" defaultValue={product ? p.oldPrice : ""} /></label>
            <label>Artwork colour<input name="color" type="color" defaultValue={p.color} /></label>
          </div>
          <div className="checks">
            <span>Categories:</span>
            {options.map((c) => (
              <label key={c}><input type="checkbox" name="categories" value={c} defaultChecked={p.categories.includes(c)} />{c}</label>
            ))}
          </div>
          <label>Image <small>(Cloudinary public ID or image URL; empty shows generated artwork)</small><input name="image" defaultValue={p.image ?? ""} /></label>
          {uploads ? (
            <label>Or upload an image <small>(max 5 MB, replaces the field above)</small><input name="file" type="file" accept="image/*" /></label>
          ) : (
            <p className="muted">To upload from here, add the Cloudinary cloud name, API key and secret to .env.local.</p>
          )}
          <div className="checks">
            <label><input type="checkbox" name="special" defaultChecked={p.special} />Show in Today Special</label>
            <label><input type="checkbox" name="hidden" defaultChecked={p.hidden} />Hide from store</label>
          </div>
        </fieldset>

        <fieldset className="box">
          <legend>Landing page</legend>
          <div className="checks">
            <label><input type="checkbox" name="customLanding" checked={custom} onChange={(e) => setCustom(e.target.checked)} />Write my own landing page text</label>
          </div>
          {!custom && <p className="muted">A short general page is generated from the product name and categories.</p>}
          <div hidden={!custom}>
            <h3>Top section</h3>
            <div className="cols">{input("tag", "Label beside brand", l.tag)}{input("kicker", "Small heading", l.kicker)}</div>
            <div className="cols">{input("headline", "Headline", l.headline)}{input("headlineHighlight", "Headline (red part)", l.headlineHighlight)}</div>
            <div className="cols">{input("lead", "Intro text", l.lead)}{input("leadBold", "Intro (bold ending)", l.leadBold)}</div>
            {area("learn", "What the buyer learns or gets", l.learn)}
            <div className="cols">{input("badge", "Offer badge", l.badge)}{input("cta", "Button text (follows the price)", l.cta)}</div>
            {area("facts", "Quick facts", l.facts)}
            <h3>Why buy</h3>
            <div className="cols">{input("why.eyebrow", "Small heading", l.why.eyebrow)}{input("why.title", "Title", l.why.title)}{input("why.titleHighlight", "Title (red part)", l.why.titleHighlight)}</div>
            {area("why.cards", "Reasons", l.why.cards)}
            <h3>Who it is for</h3>
            <div className="cols">{input("audience.eyebrow", "Small heading", l.audience.eyebrow)}{input("audience.title", "Title", l.audience.title)}</div>
            {area("audience.items", "Checklist", l.audience.items)}
            <div className="cols">{input("audience.cta", "Button text", l.audience.cta)}{input("audience.note", "Note under button", l.audience.note)}</div>
          </div>
        </fieldset>

        {state.error && <p className="error" role="alert">{state.error}</p>}
        <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save product"}</button>
      </form>

      {product && (
        <form
          action={removeProduct}
          onSubmit={(e) => { if (!confirm(`Delete "${product.name}"? This cannot be undone.`)) e.preventDefault(); }}
        >
          <input type="hidden" name="slug" value={product.slug} />
          <button className="danger">Delete product</button>
        </form>
      )}
    </>
  );
}
