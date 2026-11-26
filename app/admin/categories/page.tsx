import CategoriesManager from "@/components/admin/CategoriesManager";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getAllProducts, getSettings } from "@/lib/db";

export default async function Categories() {
  await requireAdmin();
  const [{ categories }, products] = await Promise.all([getSettings(), getAllProducts()]);
  return (
    <>
      <PageHeader title="Categories" description="Shown in the home page strip and the store menu." />
      <CategoriesManager
        categories={categories.map((c) => ({ ...c, count: products.filter((p) => p.categories.includes(c.name)).length }))}
      />
    </>
  );
}
