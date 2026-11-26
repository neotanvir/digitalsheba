import UsersManager from "@/components/admin/UsersManager";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { allUsers } from "@/lib/db";

export default async function UsersPage() {
  const actor = await requireAdmin("ADMIN");
  // Password hashes stay on the server.
  const users = (await allUsers()).map(({ id, name, email, role, active }) => ({ id, name, email, role, active }));
  return (
    <>
      <PageHeader title="Users" description="Team members who can log in to this dashboard. Managers cannot delete, or open Users and Settings." />
      <UsersManager users={users} actor={actor} />
    </>
  );
}
