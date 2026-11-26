"use client";

import { CalendarDays, ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { PRESETS, type Range } from "@/lib/analytics";

export default function DateRangePicker({ range }: { range: Range }) {
  const pathname = usePathname();
  const ref = useRef<HTMLDetailsElement>(null);
  const close = () => ref.current?.removeAttribute("open");

  useEffect(() => {
    const outside = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, []);

  // Close the menu once the new range has loaded.
  useEffect(close, [range.preset, range.start, range.end]);

  return (
    <details className="a-range" ref={ref}>
      <summary><CalendarDays size={16} aria-hidden="true" />{range.label}<ChevronDown size={16} aria-hidden="true" /></summary>
      <div className="a-menu">
        {PRESETS.map(([value, label]) => (
          <Link key={value} href={`${pathname}?range=${value}`} aria-current={range.preset === value}>{label}</Link>
        ))}
        {/* A plain GET form: the server reads the dates from the address. */}
        <form action={pathname} key={`${range.from}${range.to}`}>
          <input type="hidden" name="range" value="custom" />
          <p>Custom range</p>
          <label>From<input type="date" name="from" required defaultValue={range.from} /></label>
          <label>To<input type="date" name="to" required defaultValue={range.to} /></label>
          <button className="btn block">Apply</button>
        </form>
      </div>
    </details>
  );
}
