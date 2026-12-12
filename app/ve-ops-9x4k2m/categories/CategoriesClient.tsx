"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Edit3, Plus, Trash2 } from "lucide-react";
import {
  createCategory,
  updateCategory,
  deleteCategory,
  reorderCategories,
} from "./actions";

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  productCount: number;
}

function slugify(v: string): string {
  return v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function CategoriesClient({
  initialCategories,
  dbError,
}: {
  initialCategories: CategoryRow[];
  dbError?: string | null;
}) {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryRow[]>(initialCategories);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Create form
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [description, setDescription] = useState("");

  // Edit form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editSortOrder, setEditSortOrder] = useState(0);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const finalSlug = slug.trim() || slugify(name);
      const res = await createCategory({
        name,
        slug: finalSlug,
        description: description.trim() || null,
        sortOrder: categories.length,
      });
      setCategories((prev) => [
        ...prev,
        {
          ...res.category,
          productCount: 0,
        },
      ]);
      setName("");
      setSlug("");
      setSlugManual(false);
      setDescription("");
      setSuccess(`Created category "${res.category.name}".`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category.");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (cat: CategoryRow) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditSlug(cat.slug);
    setEditDescription(cat.description ?? "");
    setEditSortOrder(cat.sortOrder);
    setError(null);
    setSuccess(null);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await updateCategory(editingId, {
        name: editName,
        slug: editSlug,
        description: editDescription.trim() || null,
        sortOrder: editSortOrder,
      });
      setCategories((prev) =>
        prev
          .map((c) =>
            c.id === editingId
              ? { ...res.category, productCount: c.productCount }
              : c
          )
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
      setEditingId(null);
      setSuccess(`Updated category "${res.category.name}".`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update category.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (cat: CategoryRow) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await deleteCategory(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      setSuccess(`Deleted category "${cat.name}".`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete category.");
    } finally {
      setBusy(false);
    }
  };

  const moveRow = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;
    const next = [...categories];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    const updated = next.map((c, idx) => ({ ...c, sortOrder: idx }));
    setCategories(updated);
    try {
      await reorderCategories(updated.map((c) => c.id));
      setSuccess("Category order updated.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reorder categories.");
    }
  };

  return (
    <div className="vp-stack">
      <div className="vp-page-header">
        <div>
          <h1 className="vp-h1">Product Categories</h1>
          <p className="vp-subtitle">
            Organize product lines, URL slugs, and display order across the catalog.
          </p>
        </div>
        <span className="vp-badge vp-badge-neutral">{categories.length} Categories</span>
      </div>

      {dbError && (
        <div className="vp-alert vp-alert-warn">
          <strong>Database Notice:</strong> {dbError}
        </div>
      )}
      {error && <div className="vp-alert vp-alert-error">{error}</div>}
      {success && <div className="vp-alert vp-alert-success">{success}</div>}

      {/* Create Form */}
      <form onSubmit={handleCreate} className="vp-card vp-stack" style={{ gap: 14 }}>
        <h2 className="vp-h2">Add New Category</h2>
        <div className="vp-grid-2">
          <div className="vp-field">
            <label htmlFor="cat-name" className="vp-label">
              Category Name *
            </label>
            <input
              id="cat-name"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugManual) setSlug(slugify(e.target.value));
              }}
              placeholder="e.g. Core Pins"
              className="vp-input"
            />
          </div>
          <div className="vp-field">
            <label htmlFor="cat-slug" className="vp-label">
              URL Slug *
            </label>
            <input
              id="cat-slug"
              required
              value={slug}
              onChange={(e) => {
                setSlug(slugify(e.target.value));
                setSlugManual(true);
              }}
              pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
              placeholder="core-pins"
              className="vp-input vp-mono"
            />
          </div>
        </div>
        <div className="vp-field">
          <label htmlFor="cat-desc" className="vp-label">
            Description (optional)
          </label>
          <textarea
            id="cat-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief overview for category page and metadata..."
            className="vp-textarea"
            style={{ minHeight: 70 }}
          />
        </div>
        <div>
          <button type="submit" disabled={busy} className="vp-btn vp-btn-primary">
            <Plus size={15} /> Create Category
          </button>
        </div>
      </form>

      {/* Edit Drawer */}
      {editingId && (
        <form
          onSubmit={handleUpdate}
          className="vp-card vp-stack"
          style={{ gap: 14, borderColor: "var(--primary-400)", background: "#fffdf7" }}
        >
          <div className="vp-flex-between">
            <h2 className="vp-h2">Edit Category</h2>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="vp-btn vp-btn-secondary vp-btn-sm"
            >
              Cancel
            </button>
          </div>
          <div className="vp-grid-3">
            <div className="vp-field">
              <label className="vp-label">Name *</label>
              <input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="vp-input"
              />
            </div>
            <div className="vp-field">
              <label className="vp-label">Slug *</label>
              <input
                required
                value={editSlug}
                onChange={(e) => setEditSlug(slugify(e.target.value))}
                pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                className="vp-input vp-mono"
              />
            </div>
            <div className="vp-field">
              <label className="vp-label">Sort Order</label>
              <input
                type="number"
                min={0}
                value={editSortOrder}
                onChange={(e) => setEditSortOrder(parseInt(e.target.value, 10) || 0)}
                className="vp-input"
              />
            </div>
          </div>
          <div className="vp-field">
            <label className="vp-label">Description</label>
            <textarea
              rows={2}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              className="vp-textarea"
              style={{ minHeight: 70 }}
            />
          </div>
          <div>
            <button type="submit" disabled={busy} className="vp-btn vp-btn-primary">
              Save Category
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="vp-table-card">
        {categories.length === 0 ? (
          <div className="vp-empty">No categories yet. Create your first category above.</div>
        ) : (
          <div className="vp-table-wrap">
            <table className="vp-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Name / Slug</th>
                  <th>Products</th>
                  <th>Description</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat, idx) => (
                  <tr key={cat.id}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <div className="vp-flex" style={{ gap: 4 }}>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveRow(idx, -1)}
                          className="vp-btn vp-btn-secondary vp-btn-sm"
                          title="Move up"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === categories.length - 1}
                          onClick={() => moveRow(idx, 1)}
                          className="vp-btn vp-btn-secondary vp-btn-sm"
                          title="Move down"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <span className="vp-badge vp-badge-neutral vp-mono">{cat.sortOrder}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{cat.name}</div>
                      <div className="vp-help vp-mono">/{cat.slug}</div>
                    </td>
                    <td>
                      <span className="vp-badge vp-badge-blue">{cat.productCount} products</span>
                    </td>
                    <td style={{ maxWidth: 320 }}>
                      <span className="vp-help">{cat.description || "—"}</span>
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <div className="vp-flex" style={{ justifyContent: "flex-end", gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => startEdit(cat)}
                          className="vp-btn vp-btn-secondary vp-btn-sm"
                        >
                          <Edit3 size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          className="vp-btn vp-btn-danger-outline vp-btn-sm"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
