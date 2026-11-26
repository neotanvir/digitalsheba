import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import { authConfigured, isAdmin } from "@/lib/auth";

export default async function Login() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="login box">
      <h1>Store dashboard</h1>
      {authConfigured() ? (
        <LoginForm />
      ) : (
        <p>Set <code>ADMIN_PASSWORD</code> and <code>SESSION_SECRET</code> in <code>.env.local</code>, then restart the server.</p>
      )}
    </div>
  );
}
