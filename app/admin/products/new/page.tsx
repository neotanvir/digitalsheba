import ProductForm from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/auth";
import { uploadsEnabled } from "@/lib/cloudinary";
import { getSettings } from "@/lib/db";

export default async function NewProduct() {
  await requireAdmin();
  const { categories } = await getSettings();
  return (
    <>
      <h1>Add product</h1>
      <ProductForm categories={categories.map((c) => c.name)} uploads={uploadsEnabled()} />
    </>
  );
}
