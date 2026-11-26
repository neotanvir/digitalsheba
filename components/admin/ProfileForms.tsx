"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { changePassword, saveProfile } from "@/app/actions/users";
import type { SessionUser } from "@/lib/types";

type Action = (state: { error?: string; saved?: boolean }, data: FormData) => Promise<{ error?: string; saved?: boolean }>;

function useForm(serverAction: Action, reset = false) {
  const [state, action, pending] = useActionState(serverAction, {});
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    startTransition(() => action(data));
    if (reset) form.reset();
  }
  const status = (
    <>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      {state.saved && !pending && <p className="success" role="status">Saved.</p>}
    </>
  );
  return { submit, status, pending };
}

export default function ProfileForms({ user }: { user: SessionUser }) {
  const details = useForm(saveProfile);
  const password = useForm(changePassword, true);

  return (
    <>
      <form onSubmit={details.submit} className="a-card a-pad a-stack">
        <h2>Your details</h2>
        <label>Name<input name="name" required maxLength={80} defaultValue={user.name} autoComplete="name" /></label>
        <label>Email<input name="email" type="email" required defaultValue={user.email} autoComplete="email" /></label>
        <label>Current password (only to change your email)<input name="current" type="password" autoComplete="current-password" /></label>
        {details.status}
        <button className="btn" disabled={details.pending}>Save details</button>
      </form>
      <form onSubmit={password.submit} className="a-card a-pad a-stack">
        <h2>Change password</h2>
        <label>Current password<input name="current" type="password" required autoComplete="current-password" /></label>
        <label>New password (10+ characters)<input name="password" type="password" required minLength={10} autoComplete="new-password" /></label>
        <label>Repeat new password<input name="confirm" type="password" required minLength={10} autoComplete="new-password" /></label>
        {password.status}
        <button className="btn" disabled={password.pending}>Change password</button>
      </form>
    </>
  );
}
