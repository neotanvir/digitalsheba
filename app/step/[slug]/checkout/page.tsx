import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CheckoutForm from "@/components/CheckoutForm";
import { getProduct, getSettings } from "@/lib/db";
import { toCard } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Checkout" };

export default async function Page({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  return (
    <main>
      <CheckoutForm lines={[{ product: toCard(product), qty: 1 }]} whatsapp={(await getSettings()).whatsapp} />
    </main>
  );
}
