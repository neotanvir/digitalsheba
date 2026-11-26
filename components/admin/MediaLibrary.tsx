"use client";

import { Upload, X } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { addMediaLink, deleteMedia, listMedia, updateMedia, uploadMedia } from "@/app/actions/media";
import { formatDate } from "@/lib/analytics";
import type { Media } from "@/lib/types";
import { imageUrl } from "@/lib/utils";

type Props = {
  /** Product names (or "Logo") using each image, shown on the Media page. */
  usage?: Record<string, string[]>;
  /** Picker mode: choosing an image calls this instead of opening its details. */
  onPick?: (src: string) => void;
  canDelete?: boolean;
};

const size = (bytes: number) => (!bytes ? "—" : bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1048576).toFixed(1)} MB`);
const preview = (src: string, width: number) => imageUrl(src, width) ?? "";

export default function MediaLibrary({ usage = {}, onPick, canDelete = false }: Props) {
  const [items, setItems] = useState<Media[] | null>(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [over, setOver] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  const reload = () => listMedia().then(setItems).catch(() => setMessage("Could not load the library."));
  useEffect(() => {
    reload();
  }, []);

  const open = items?.find((m) => m.id === openId);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  const shown = (items ?? []).filter((m) => `${m.name} ${m.alt}`.toLowerCase().includes(search.toLowerCase()));

  async function upload(files: FileList | null) {
    if (!files?.length || busy) return;
    setMessage("");
    const errors: string[] = [];
    for (const [i, file] of [...files].entries()) {
      setBusy(`Uploading ${i + 1} of ${files.length}…`);
      if (file.size > 4 * 1024 * 1024) {
        errors.push(`${file.name}: images must be under 4 MB.`);
        continue;
      }
      const data = new FormData();
      data.set("file", file);
      try {
        const result = await uploadMedia(data);
        if (result.error) errors.push(result.error);
      } catch {
        errors.push(`${file.name}: upload failed`);
      }
    }
    await reload();
    setBusy("");
    setMessage(errors.join(" "));
  }

  function drop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    upload(e.dataTransfer.files);
  }

  async function addLink(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const result = await addMediaLink(String(new FormData(form).get("url")));
    setMessage(result.error ?? "");
    if (!result.error) {
      form.reset();
      await reload();
    }
  }

  async function remove(ids: number[]) {
    if (!confirm(`Delete ${ids.length} image(s)? This cannot be undone.`)) return;
    const result = await deleteMedia(ids);
    setMessage(result.error ?? "");
    setSelected([]);
    dialog.current?.close();
    await reload();
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const result = await updateMedia(openId!, String(data.get("name")), String(data.get("alt")));
    setMessage(result.error ?? "");
    if (!result.error) {
      await reload();
      dialog.current?.close();
    }
  }

  async function copy(src: string) {
    try {
      await navigator.clipboard.writeText(new URL(preview(src, 1600), location.origin).href);
      setMessage("Address copied.");
    } catch {
      setMessage("Could not copy.");
    }
    dialog.current?.close();
  }

  return (
    <>
      <div
        className={`a-drop ${over ? "over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <label className="btn a-group">
          <Upload size={16} aria-hidden="true" />
          {busy || "Upload images"}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden disabled={!!busy}
            onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
        </label>
        <span className="muted">or drop files here. JPG, PNG, WebP or GIF, up to 4 MB each.</span>
      </div>

      <div className="a-filters">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search images…" aria-label="Search images" />
        <form onSubmit={addLink} className="a-filters">
          <input name="url" type="url" required placeholder="https://… add by link" aria-label="Image address" />
          <button className="a-outline">Add link</button>
        </form>
      </div>

      {message && <p role="status">{message}</p>}
      {selected.length > 0 && (
        <div className="a-bulk">
          <b>{selected.length} selected</b>
          <button type="button" className="down" onClick={() => remove(selected)}>Delete</button>
          <button type="button" onClick={() => setSelected([])}>Clear</button>
        </div>
      )}

      {items === null ? (
        <p className="a-empty">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="a-card a-empty">No images found.</p>
      ) : (
        <div className="a-media-grid">
          {shown.map((m) => (
            <div key={m.id} className={`a-tile ${selected.includes(m.id) ? "selected" : ""}`}>
              <button type="button" onClick={() => (onPick ? onPick(m.src) : setOpenId(m.id))}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview(m.src, 300)} alt={m.alt || m.name} loading="lazy" />
                <span>{m.name}</span>
              </button>
              {!onPick && canDelete && (
                <input type="checkbox" checked={selected.includes(m.id)} aria-label={`Select ${m.name}`}
                  onChange={() => setSelected((s) => (s.includes(m.id) ? s.filter((id) => id !== m.id) : [...s, m.id]))} />
              )}
            </div>
          ))}
        </div>
      )}

      {!onPick && (
        <dialog ref={dialog} className="a-modal" onClose={() => setOpenId(null)}>
          {open && (
            <>
              <div className="a-widget-head">
                <h2>Image details</h2>
                <button type="button" className="a-icon" onClick={() => dialog.current?.close()} aria-label="Close"><X size={18} /></button>
              </div>
              <div className="a-widget-body">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="a-preview" src={preview(open.src, 800)} alt={open.alt || open.name} />
                <p className="muted">{size(open.bytes)} · {open.source} · added {formatDate(open.createdAt)}</p>
                <p className="muted">Used by: {usage[open.src]?.join(", ") || "nothing yet"}</p>
                <form onSubmit={save} className="a-stack" key={open.id}>
                  <label>Name<input name="name" required defaultValue={open.name} maxLength={150} /></label>
                  <label>Alt text<input name="alt" defaultValue={open.alt} maxLength={200} placeholder="Describe the picture" /></label>
                  <div className="a-field-row">
                    <button className="btn">Save</button>
                    <button type="button" className="a-outline" onClick={() => copy(open.src)}>Copy address</button>
                    {canDelete && <button type="button" className="a-outline down" onClick={() => remove([open.id])}>Delete</button>}
                  </div>
                </form>
              </div>
            </>
          )}
        </dialog>
      )}
    </>
  );
}
