import ProfileForms from "@/components/admin/ProfileForms";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/types";

export default async function ProfilePage() {
  const user = await requireAdmin();
  return (
    <>
      <PageHeader title="Your profile" description={`Signed in as ${ROLE_LABELS[user.role]}.`} />
      {user.id === 0 ? (
        <div className="a-card a-pad">
          <p>
            You are using the owner password. Change it with <code>ADMIN_PASSWORD</code> in <code>.env.local</code>, then restart the server.
          </p>
          <p className="muted">For a personal login with its own profile, add yourself on the Users page as a Super Admin.</p>
        </div>
      ) : (
        <ProfileForms user={user} />
      )}
    </>
  );
}
