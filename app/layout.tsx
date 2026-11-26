import type { Metadata } from "next";
import { Hind_Siliguri, Noto_Serif_Bengali } from "next/font/google";
import type { ReactNode } from "react";
import { StoreProvider } from "@/components/Store";
import { getProducts, getSettings } from "@/lib/db";
import "./globals.css";

const sans = Hind_Siliguri({ subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700"], variable: "--sans" });
const serif = Noto_Serif_Bengali({ subsets: ["bengali", "latin"], weight: ["700", "900"], variable: "--serif" });

// Render per request so dashboard changes show immediately.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { name, description } = await getSettings();
  return { title: { default: name, template: `%s – ${name}` }, description };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [products, settings] = await Promise.all([getProducts(), getSettings()]);
  return (
    <html lang="bn" className={`${sans.variable} ${serif.variable}`} data-scroll-behavior="smooth">
      <body>
        <StoreProvider products={products} settings={settings}>{children}</StoreProvider>
      </body>
    </html>
  );
}
