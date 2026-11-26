import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "@/app/actions/admin";
import { isAdmin } from "@/lib/auth";
import "./admin.css";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const signedIn = await isAdmin();
  return (
    <div className="admin" lang="en">
      {signedIn && (
        <nav className="admin-nav">
          <b>Dashboard</b>
          <Link href="/admin">Overview</Link>
          <Link href="/admin/orders">Orders</Link>
          <Link href="/admin/products">Products</Link>
          <Link href="/admin/settings">Settings</Link>
          <a href="/" target="_blank">View store ↗</a>
          <form action={logout}><button>Log out</button></form>
        </nav>
      )}
      <main className="admin-main">{children}</main>
    </div>
  );
}
