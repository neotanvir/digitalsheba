import type { Metadata } from "next";
import type { ReactNode } from "react";
import Shell from "@/components/admin/Shell";
import { currentUser } from "@/lib/auth";
import { getSettings, orderStats } from "@/lib/db";
import "./admin.css";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  if (!user) {
    return <div className="admin" lang="en"><main className="a-main">{children}</main></div>;
  }
  const [{ name }, stats] = await Promise.all([getSettings(), orderStats()]);
  return <Shell brand={name} newOrders={stats.new?.count ?? 0} user={user}>{children}</Shell>;
}
