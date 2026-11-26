"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { imageUrl } from "@/lib/utils";
import MediaLibrary from "./MediaLibrary";

type Props = { name: string; label: string; initial?: string | string[]; multiple?: boolean };

/** Form field that picks from the media library; submits one hidden input per image. */
export default function ImageField({ name, label, initial, multiple = false }: Props) {
  const [values, setValues] = useState<string[]>(() => [initial ?? []].flat().filter(Boolean));
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  function pick(src: string) {
    setValues((v) => (multiple ? (v.includes(src) ? v : [...v, src].slice(0, 8)) : [src]));
    // Unmount directly rather than waiting for the dialog's close event.
    setOpen(false);
  }

  return (
    <div className="a-field">
      <b>{label}</b>
      <div className="a-field-row">
        {values.map((src) => (
          <span key={src} className="a-field-item">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl(src, 200) ?? ""} alt="" />
            <button type="button" onClick={() => setValues(values.filter((v) => v !== src))} aria-label="Remove image"><X size={13} /></button>
            <input type="hidden" name={name} value={src} />
          </span>
        ))}
        <button type="button" className="a-outline" onClick={() => setOpen(true)}>
          {multiple ? "Add image" : values.length ? "Change" : "Choose image"}
        </button>
      </div>

      {/* Mounted only while open, so its forms are never nested in the page's form. */}
      {open && <Portal dialogRef={dialog} onClose={() => setOpen(false)} onPick={pick} />}
    </div>
  );
}

function Portal({ dialogRef, onClose, onPick }: {
  dialogRef: React.RefObject<HTMLDialogElement | null>; onClose: () => void; onPick: (src: string) => void;
}) {
  const [target, setTarget] = useState<Element | null>(null);
  useEffect(() => setTarget(document.querySelector(".admin")), []);
  useEffect(() => {
    if (target && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [target, dialogRef]);
  if (!target) return null;
  return createPortal(
    // React events bubble through portals, so stop the library's forms from reaching the outer form.
    <dialog ref={dialogRef} className="a-modal wide" onClose={onClose} onSubmit={(e) => e.stopPropagation()}>
      <div className="a-widget-head">
        <h2>Media library</h2>
        <button type="button" className="a-icon" onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      <div className="a-widget-body a-stack"><MediaLibrary onPick={onPick} /></div>
    </dialog>,
    target,
  );
}
