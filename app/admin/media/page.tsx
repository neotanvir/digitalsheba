import MediaLibrary from "@/components/admin/MediaLibrary";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getAllProducts, getSettings } from "@/lib/db";
import { usingCloudinary } from "@/lib/media-store";
import { hasRole } from "@/lib/types";

export default async function MediaPage() {
  const user = await requireAdmin();
  const [products, settings] = await Promise.all([getAllProducts(), getSettings()]);
  const usage: Record<string, string[]> = {};
  const use = (src: string | undefined, by: string) => src && (usage[src] ??= []).push(by);
  use(settings.logo, "Logo");
  for (const p of products) for (const src of new Set([p.image, ...(p.gallery ?? [])])) use(src, p.name);

  return (
    <>
      <PageHeader
        title="Media"
        description={usingCloudinary() ? "Uploads are stored in Cloudinary." : "Uploads are stored on this computer. Add Cloudinary keys to store them online."}
      />
      <MediaLibrary usage={usage} canDelete={hasRole(user, "ADMIN")} />
    </>
  );
}
