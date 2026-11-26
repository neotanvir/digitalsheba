import Link from "next/link";
import type { ReactNode } from "react";
import Brand from "@/components/Brand";
import Header from "@/components/Header";
import { StoreProvider } from "@/components/Store";
import WhatsAppButton from "@/components/WhatsAppButton";
import { getProducts, getSettings } from "@/lib/db";
import { toCard } from "@/lib/types";

export default async function StoreLayout({ children }: { children: ReactNode }) {
  const [site, products] = await Promise.all([getSettings(), getProducts()]);
  return (
    <StoreProvider products={products.map(toCard)} settings={site}>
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
    </StoreProvider>
  );
}
