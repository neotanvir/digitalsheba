"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { deleteUser, saveUser } from "@/app/actions/users";
import { canManage, ROLE_LABELS, ROLES, type Role, type SessionUser } from "@/lib/types";
import { Badge } from "./ui";

type Row = SessionUser & { active: boolean };

function UserForm({ user, actor, onDone }: { user?: Row; actor: SessionUser; onDone: () => void }) {
  const [state, action, pending] = useActionState(async (previous: { error?: string }, data: FormData) => {
    const result = await saveUser(previous, data);
    if (result.saved) onDone();
    return result;
  }, {});

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  }

  return (
    <form onSubmit={submit} className="a-card a-pad a-stack">
      <h2>{user ? `Edit ${user.name}` : "Add a user"}</h2>
      <input type="hidden" name="id" value={user?.id ?? ""} />
      <div className="cols">
        <label>Name<input name="name" required maxLength={80} defaultValue={user?.name} autoComplete="off" /></label>
        <label>Email<input name="email" type="email" required maxLength={150} defaultValue={user?.email} autoComplete="off" /></label>
        <label>Role
          <select name="role" defaultValue={user?.role ?? "MANAGER"}>
            {ROLES.filter((r) => canManage(actor, r)).map((r: Role) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
        </label>
        <label>{user ? "New password (empty keeps it)" : "Password (10+ characters)"}
          <input name="password" type="password" minLength={10} required={!user} autoComplete="new-password" />
        </label>
      </div>
      {user && <div className="checks"><label><input type="checkbox" name="active" defaultChecked={user.active} />Account can log in</label></div>}
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className="a-field-row">
        <button className="btn" disabled={pending}>{user ? "Save user" : "Add user"}</button>
        <button type="button" className="a-outline" onClick={onDone}>Cancel</button>
      </div>
    </form>
  );
}

export default function UsersManager({ users, actor }: { users: Row[]; actor: SessionUser }) {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const target = users.find((u) => u.id === editing);
  const done = () => setEditing(null);

  return (
    <>
      <div><button type="button" className="btn" onClick={() => setEditing("new")}>+ Add user</button></div>
      {editing !== null && <UserForm key={editing} user={target} actor={actor} onDone={done} />}
      {users.length === 0 ? (
        <p className="a-card a-empty">No team members yet. Only the owner password can log in.</p>
      ) : (
        <div className="a-card a-table">
          <table>
            <thead><tr><th>User</th><th>Role</th><th>Status</th><th /></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}<small>{u.email}</small></td>
                  <td>{ROLE_LABELS[u.role]}</td>
                  <td><Badge tone={u.active ? "green" : "gray"}>{u.active ? "Active" : "Disabled"}</Badge></td>
                  <td>
                    {u.id === actor.id ? <span className="muted">You</span> : canManage(actor, u.role) && (
                      <span className="a-group">
                        <button type="button" className="a-link" onClick={() => setEditing(u.id)}>Edit</button>
                        <button type="button" className="a-link down" onClick={() => {
                          if (confirm(`Delete ${u.name}? This cannot be undone.`)) startTransition(() => deleteUser(u.id));
                        }}>Delete</button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
