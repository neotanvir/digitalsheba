"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { saveSettings } from "@/app/actions/admin";
import type { Pages, Settings } from "@/lib/types";

export default function SettingsForm({ settings: s, pages }: { settings: Settings; pages: Pages }) {
  const [state, action, pending] = useActionState(saveSettings, {});

  // Submitting by hand stops React from resetting the fields after saving.
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  }

  const input = (name: keyof Settings, label: string) => (
    <label>{label}<input name={name} defaultValue={String(s[name])} /></label>
  );

  return (
    <form onSubmit={submit}>
      <fieldset className="box">
        <legend>Store</legend>
        <div className="cols">{input("name", "Store name")}{input("domain", "Domain")}</div>
        {input("description", "Description (shown to search engines)")}
        <div className="cols">{input("whatsapp", "WhatsApp number (receives orders)")}{input("phone", "Public phone (empty hides it)")}</div>
        <div className="cols">{input("heroTitle", "Home headline")}{input("heroHighlight", "Headline (coloured part)")}</div>
      </fieldset>

      <fieldset className="box">
        <legend>Categories and services</legend>
        <label>
          Categories <small>(one per line: icon | name)</small>
          <textarea name="categories" rows={7} defaultValue={s.categories.map((c) => `${c.icon} | ${c.name}`).join("\n")} />
        </label>
        <label>
          Services <small>(one per line: icon | title | description | popular)</small>
          <textarea name="services" rows={9} defaultValue={s.services.map((x) => [x.icon, x.title, x.text, x.popular ? "popular" : ""].join(" | ")).join("\n")} />
        </label>
      </fieldset>

      <fieldset className="box">
        <legend>Pages</legend>
        {Object.entries(pages).map(([key, page]) => (
          <div key={key}>
            <label>Title of /{key}<input name={`page.${key}.title`} defaultValue={page.title} /></label>
            <label>Text <small>(one paragraph per line)</small><textarea name={`page.${key}.body`} rows={4} defaultValue={page.body.join("\n")} /></label>
          </div>
        ))}
      </fieldset>

      {state.error && <p className="error" role="alert">{state.error}</p>}
      {state.saved && !pending && <p className="success" role="status">Saved.</p>}
      <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
