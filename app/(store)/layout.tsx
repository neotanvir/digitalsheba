import Link from "next/link";
import type { ReactNode } from "react";
import Brand from "@/components/Brand";
import Header from "@/components/Header";
import WhatsAppButton from "@/components/WhatsAppButton";
import { getSettings } from "@/lib/db";

export default async function StoreLayout({ children }: { children: ReactNode }) {
  const site = await getSettings();
  return (
    <>
      <Header />
      <main>{children}</main>
      <footer className="footer">
        <p className="logo"><Brand settings={site} /></p>
        <nav>
          <Link href="/faqs">FAQs</Link>
          <Link href="/privacy-policy">Privacy Policy</Link>
          <Link href="/about-us">About Us</Link>
        </nav>
        <p className="copy">© Copyright by {site.domain}</p>
      </footer>
      <WhatsAppButton />
    </>
  );
}
