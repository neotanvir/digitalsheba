"use client";

import {
  BarChart3, Bell, CircleUser, ExternalLink, FolderTree, Image as ImageIcon, LayoutDashboard, LogOut, Menu, Moon,
  Package, Settings, ShoppingBag, Sun, Truck, UserCog, Users, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { logout } from "@/app/actions/admin";
import { hasRole, ROLE_LABELS, type SessionUser } from "@/lib/types";

const NAV = [
  ["/admin", "Dashboard", LayoutDashboard],
  ["/admin/products", "Products", Package],
  ["/admin/categories", "Categories", FolderTree],
  ["/admin/media", "Media", ImageIcon],
  ["/admin/orders", "Orders", ShoppingBag],
  ["/admin/courier", "Courier", Truck],
  ["/admin/customers", "Customers", Users],
  ["/admin/reports", "Reports", BarChart3],
  ["/admin/users", "Users", UserCog],
  ["/admin/settings", "Settings", Settings],
] as const;
const ADMIN_ONLY: string[] = ["/admin/users", "/admin/settings"];

type Props = { brand: string; newOrders: number; user: SessionUser; children: ReactNode };

export default function Shell({ brand, newOrders, user, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    try {
      setDark(localStorage.getItem("admin-theme") === "dark");
    } catch {}
  }, []);

  function toggleTheme() {
    setDark(!dark);
    try {
      localStorage.setItem("admin-theme", dark ? "light" : "dark");
    } catch {}
  }

  return (
    <div className="admin" data-theme={dark ? "dark" : "light"} lang="en">
      {open && <div className="a-overlay" onClick={() => setOpen(false)} />}
      <aside className={`a-sidebar ${open ? "open" : ""}`}>
        <div className="a-brand">
          <Link href="/admin">{brand}</Link>
          <button className="a-icon a-mobile" onClick={() => setOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav aria-label="Admin">
          {NAV.filter(([href]) => hasRole(user, "ADMIN") || !ADMIN_ONLY.includes(href)).map(([href, label, Icon]) => {
            const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
                <Icon size={16} aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="a-body">
        <header className="a-topbar">
          <div className="a-group">
            <button className="a-icon a-mobile" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
            <b>Admin Dashboard</b>
          </div>
          <div className="a-group">
            <a className="a-store" href="/" target="_blank"><ExternalLink size={16} aria-hidden="true" />View store</a>
            <button className="a-icon" onClick={toggleTheme} aria-label={dark ? "Use light theme" : "Use dark theme"}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link className="a-icon" href="/admin/orders?status=new" aria-label={`${newOrders} new orders`}>
              <Bell size={18} />
              {newOrders > 0 && <span className="a-count">{newOrders > 99 ? "99+" : newOrders}</span>}
            </Link>
            <Link className="a-account" href="/admin/profile" aria-label="Your profile">
              <CircleUser size={20} aria-hidden="true" />
              <span>{user.name}<small>{ROLE_LABELS[user.role]}</small></span>
            </Link>
            <form action={logout}>
              <button className="a-icon" aria-label="Log out" title="Log out"><LogOut size={18} /></button>
            </form>
          </div>
        </header>
        <main className="a-main">{children}</main>
      </div>
    </div>
  );
}
