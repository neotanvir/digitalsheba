"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { login } from "@/app/actions/admin";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, {});

  // Submitting by hand keeps the email filled in after a wrong password.
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  }

  return (
    <form onSubmit={submit}>
      <label>Email <small>(leave empty for the owner password)</small><input name="email" type="email" autoComplete="username" /></label>
      <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn block" disabled={pending}>Log in</button>
    </form>
  );
}
