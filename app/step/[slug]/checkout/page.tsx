import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CheckoutForm from "@/components/CheckoutForm";
import { getProduct } from "@/lib/db";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Checkout" };

export default async function Page({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  return (
    <main>
      <CheckoutForm lines={[{ product, qty: 1 }]} />
    </main>
  );
}
