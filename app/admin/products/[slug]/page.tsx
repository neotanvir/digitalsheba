import { notFound } from "next/navigation";
import ProductForm from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { getAllProducts, getSettings } from "@/lib/db";
import { hasRole } from "@/lib/types";

export default async function EditProduct({ params }: { params: Promise<{ slug: string }> }) {
  const user = await requireAdmin();
  const { slug } = await params;
  const product = (await getAllProducts()).find((p) => p.slug === slug);
  if (!product) notFound();
  const { categories } = await getSettings();
  return (
    <>
      <h1>Edit product</h1>
      <ProductForm key={product.slug} product={product} categories={categories.map((c) => c.name)} canDelete={hasRole(user, "ADMIN")} />
    </>
  );
}
