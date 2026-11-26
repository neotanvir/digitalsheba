import type { Metadata } from "next";
import CartCheckout from "@/components/CartCheckout";

export const metadata: Metadata = { title: "Checkout" };

export default function Page() {
  return <CartCheckout />;
}
