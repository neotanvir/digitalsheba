"use client";

import { Trash2 } from "lucide-react";
import { startTransition, useActionState, type FormEvent } from "react";
import { removeCategory, saveCategory } from "@/app/actions/admin";
import type { Category } from "@/lib/types";

type Row = Category & { count: number };

function CategoryForm({ category }: { category?: Row }) {
  const [state, action, pending] = useActionState(saveCategory, {});

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    startTransition(() => action(data));
    if (!category) form.reset();
  }

  return (
    <form onSubmit={submit} className="a-category">
      <input type="hidden" name="original" value={category?.name ?? ""} />
      <input name="icon" defaultValue={category?.icon ?? "📦"} maxLength={8} aria-label="Icon" />
      <input name="name" defaultValue={category?.name} required maxLength={40} placeholder="Category name" aria-label="Name" />
      <button className="btn" disabled={pending}>{category ? "Save" : "Add"}</button>
      {category && (
        <>
          <span className="muted">{category.count} products</span>
          <button
            type="button"
            className="a-icon"
            aria-label={`Delete ${category.name}`}
            onClick={() => {
              if (confirm(`Delete "${category.name}"? Products stay, but lose this category.`)) {
                startTransition(() => removeCategory(category.name));
              }
            }}
          >
            <Trash2 size={16} />
          </button>
        </>
      )}
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}

export default function CategoriesManager({ categories }: { categories: Row[] }) {
  return (
    <>
      <div className="a-card a-pad"><h2>Add a category</h2><CategoryForm /></div>
      <div className="a-card a-pad">
        <h2>Your categories</h2>
        {categories.length === 0 && <p className="muted">No categories yet.</p>}
        {categories.map((c) => <CategoryForm key={`${c.name}|${c.icon}`} category={c} />)}
      </div>
    </>
  );
}
