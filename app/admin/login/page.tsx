import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import { authConfigured, currentUser } from "@/lib/auth";
import { getSettings } from "@/lib/db";

export default async function Login() {
  if (await currentUser()) redirect("/admin");
  const { name } = await getSettings();
  return (
    <div className="a-login">
      <p className="a-login-brand">{name}</p>
      <div className="a-card a-pad">
        <h1>Welcome back</h1>
        <p className="muted">Log in to your store dashboard</p>
        {authConfigured() ? (
          <LoginForm />
        ) : (
          <p>Set <code>ADMIN_PASSWORD</code> and <code>SESSION_SECRET</code> in <code>.env.local</code>, then restart the server.</p>
        )}
      </div>
    </div>
  );
}
