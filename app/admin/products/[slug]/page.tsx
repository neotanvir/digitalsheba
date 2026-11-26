import { notFound } from "next/navigation";
import ProductForm from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { uploadsEnabled } from "@/lib/cloudinary";
import { getAllProducts, getSettings } from "@/lib/db";

export default async function EditProduct({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin();
  const { slug } = await params;
  const product = (await getAllProducts()).find((p) => p.slug === slug);
  if (!product) notFound();
  const { categories } = await getSettings();
  return (
    <>
      <h1>Edit product</h1>
      <ProductForm key={product.slug} product={product} categories={categories.map((c) => c.name)} uploads={uploadsEnabled()} />
    </>
  );
}
