import SettingsForm from "@/components/admin/SettingsForm";
import { requireAdmin } from "@/lib/auth";
import { getPages, getSettings } from "@/lib/db";

export default async function SettingsPage() {
  await requireAdmin();
  const [settings, pages] = await Promise.all([getSettings(), getPages()]);
  return (
    <>
      <h1>Settings</h1>
      <SettingsForm settings={settings} pages={pages} />
    </>
  );
}
