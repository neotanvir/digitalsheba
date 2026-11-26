import SettingsForm from "@/components/admin/SettingsForm";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getPages, getSettings } from "@/lib/db";

export default async function SettingsPage() {
  await requireAdmin("ADMIN");
  const [settings, pages] = await Promise.all([getSettings(), getPages()]);
  return (
    <>
      <PageHeader title="Settings" description="Store identity, home page text, services and footer pages." />
      <SettingsForm settings={settings} pages={pages} />
    </>
  );
}
