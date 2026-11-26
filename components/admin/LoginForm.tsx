"use client";

import { useActionState } from "react";
import { login } from "@/app/actions/admin";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action}>
      <label>Password<input name="password" type="password" required autoComplete="current-password" autoFocus /></label>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn block" disabled={pending}>Log in</button>
    </form>
  );
}
