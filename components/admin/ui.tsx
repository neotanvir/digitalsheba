import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { OrderStatus } from "@/lib/types";

export function PageHeader({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="a-header">
      <div>
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, href, current, previous }: {
  label: string; value: string; icon: LucideIcon; href: string; current: number; previous: number | null;
}) {
  let delta: { text: string; down: boolean } | null = null;
  if (previous === 0) delta = { text: current > 0 ? "New activity" : "No prior data", down: false };
  else if (previous !== null) {
    const pct = Math.round(((current - previous) / previous) * 100);
    delta = { text: `${pct >= 0 ? "+" : ""}${pct}% vs previous period`, down: pct < 0 };
  }
  return (
    <Link href={href} className="a-card a-stat">
      <span className="a-stat-top">
        <span>{label}</span>
        <i><Icon size={16} aria-hidden="true" /></i>
      </span>
      <strong>{value}</strong>
      {delta && (
        <small className={delta.down ? "down" : ""}>
          {delta.down ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}
          {delta.text}
        </small>
      )}
    </Link>
  );
}

export function Widget({ title, href, children }: { title: string; href?: string; children: ReactNode }) {
  return (
    <section className="a-card">
      <div className="a-widget-head">
        <h2>{title}</h2>
        {href && <Link href={href}>View all</Link>}
      </div>
      <div className="a-widget-body">{children}</div>
    </section>
  );
}

const TONES: Record<OrderStatus, string> = { new: "amber", paid: "blue", delivered: "green", cancelled: "red" };

export function Badge({ tone = "gray", children }: { tone?: string; children: ReactNode }) {
  return <span className={`a-badge ${tone}`}>{children}</span>;
}

export const StatusBadge = ({ status }: { status: OrderStatus }) => (
  <Badge tone={TONES[status]}>{status[0].toUpperCase() + status.slice(1)}</Badge>
);

export const PAGE_SIZE = 20;

export function paginate<T>(rows: T[], page: string | undefined) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(pages, Math.max(1, Math.floor(Number(page)) || 1));
  return { rows: rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE), page: current, pages, total: rows.length };
}

export function Pagination({ page, pages, total, path, query }: {
  page: number; pages: number; total: number; path: string; query: Record<string, string | undefined>;
}) {
  const href = (p: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (value && key !== "page") params.set(key, value);
    params.set("page", String(p));
    return `${path}?${params}`;
  };
  return (
    <div className="a-pagination">
      <span className="muted">{total} {total === 1 ? "result" : "results"}</span>
      {pages > 1 && (
        <div className="a-group">
          {page > 1 && <Link className="a-page" href={href(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></Link>}
          <span>{page} / {pages}</span>
          {page < pages && <Link className="a-page" href={href(page + 1)} aria-label="Next page"><ChevronRight size={16} /></Link>}
        </div>
      )}
    </div>
  );
}
