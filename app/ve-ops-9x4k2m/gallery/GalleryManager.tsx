"use client";

import { useState, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Edit3, Trash2, Upload } from "lucide-react";
import { applyOption2WatermarkToFile } from "@/lib/client/watermarkUpload";
import {
  createGalleryImage,
  updateGalleryImage,
  deleteGalleryImage,
  toggleGalleryPublish,
  reorderGalleryImages,
} from "./actions";

type Category = { id: string; name: string; slug: string };
type GalleryImage = {
  id: string;
  blobUrl: string;
  title: string | null;
  alt: string | null;
  caption: string | null;
  category: string | null;
  sortOrder: number;
  isPublished: boolean;
};

export default function GalleryManager({
  initialImages,
  categories,
}: {
  initialImages: GalleryImage[];
  categories: Category[];
}) {
  const router = useRouter();
  const [images, setImages] = useState<GalleryImage[]>(initialImages);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [filterCategory, setFilterCategory] = useState("ALL");

  const [title, setTitle] = useState("");
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState(categories[0]?.name ?? "Pins");
  const [sortOrder, setSortOrder] = useState(0);
  const [isPublished, setIsPublished] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAlt, setEditAlt] = useState("");
  const [editCaption, setEditCaption] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editSortOrder, setEditSortOrder] = useState(0);
  const [editIsPublished, setEditIsPublished] = useState(true);
  const editFileRef = useRef<HTMLInputElement>(null);

  const categoryOptions = [...categories.map((c) => c.name)];
  const requiredCats = ["Pins", "Inserts", "Dies", "Products", "Cores", "Gallery", "Cooling Systems", "Accessories"];
  for (const rc of requiredCats) {
    if (!categoryOptions.includes(rc)) categoryOptions.push(rc);
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError("Please select an image file (JPG, PNG, WEBP, GIF — max 5MB).");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setError("Only JPG, PNG, WEBP, or GIF images are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("File size must be 5MB or less.");
      return;
    }
    setUploading(true);
    const watermarkedFile = await applyOption2WatermarkToFile(file);
    const fd = new FormData();
    fd.set("file", watermarkedFile);
    fd.set("title", title);
    fd.set("alt", alt);
    fd.set("caption", caption);
    fd.set("category", category);
    fd.set("sortOrder", String(sortOrder));
    fd.set("isPublished", String(isPublished));
    try {
      const res = await createGalleryImage(fd);
      if (res.success) {
        setImages((prev) => [...prev, res.image].sort((a, b) => a.sortOrder - b.sortOrder));
        setSuccess("Gallery image uploaded and published.");
        setTitle("");
        setAlt("");
        setCaption("");
        setSortOrder(0);
        if (fileRef.current) fileRef.current.value = "";
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const startEdit = (img: GalleryImage) => {
    setEditingId(img.id);
    setEditTitle(img.title ?? "");
    setEditAlt(img.alt ?? "");
    setEditCaption(img.caption ?? "");
    setEditCategory(img.category ?? categoryOptions[0] ?? "Pins");
    setEditSortOrder(img.sortOrder);
    setEditIsPublished(img.isPublished);
    setError(null);
    setSuccess(null);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setError(null);
    setSuccess(null);
    const fd = new FormData();
    fd.set("id", editingId);
    fd.set("title", editTitle);
    fd.set("alt", editAlt);
    fd.set("caption", editCaption);
    fd.set("category", editCategory);
    fd.set("sortOrder", String(editSortOrder));
    fd.set("isPublished", String(editIsPublished));
    const file = editFileRef.current?.files?.[0];
    if (file && file.size > 0) {
      if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
        setError("Only JPG, PNG, WEBP, or GIF images are allowed.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError("Replacement file must be 5MB or less.");
        return;
      }
      const watermarkedFile = await applyOption2WatermarkToFile(file);
      fd.set("file", watermarkedFile);
    }
    try {
      const res = await updateGalleryImage(editingId, fd);
      if (res.success) {
        setImages((prev) =>
          prev
            .map((p) => (p.id === res.image.id ? res.image : p))
            .sort((a, b) => a.sortOrder - b.sortOrder)
        );
        setSuccess("Gallery image updated.");
        setEditingId(null);
        if (editFileRef.current) editFileRef.current.value = "";
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Permanently delete this gallery image?")) return;
    setError(null);
    try {
      await deleteGalleryImage(id);
      setImages((prev) => prev.filter((p) => p.id !== id));
      setSuccess("Gallery image deleted.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const handleToggle = async (id: string, current: boolean) => {
    setError(null);
    try {
      const res = await toggleGalleryPublish({ id, isPublished: !current });
      if (res.success) {
        setImages((prev) =>
          prev.map((p) => (p.id === id ? { ...p, isPublished: res.isPublished } : p))
        );
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Toggle failed");
    }
  };

  const persistOrder = (next: GalleryImage[]) => {
    const reordered = next.map((im, idx) => ({ ...im, sortOrder: idx }));
    setImages(reordered);
    startTransition(async () => {
      try {
        await reorderGalleryImages(reordered.map((im) => im.id));
        setSuccess("Gallery order saved.");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Reorder failed");
      }
    });
  };

  const handleDrop = (dropIdx: number) => {
    if (dragIndex === null || dragIndex === dropIdx) {
      setDragIndex(null);
      return;
    }
    const next = [...images];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(dropIdx, 0, moved);
    setDragIndex(null);
    persistOrder(next);
  };

  const moveRow = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    persistOrder(next);
  };

  const sorted = images
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .filter((im) => filterCategory === "ALL" || im.category === filterCategory);

  return (
    <div className="vp-stack">
      {error && <div className="vp-alert vp-alert-error">{error}</div>}
      {success && <div className="vp-alert vp-alert-success">{success}</div>}

      {/* Upload Form */}
      <form onSubmit={handleCreate} className="vp-card vp-stack" style={{ gap: 14 }}>
        <h2 className="vp-h2">Upload New Gallery Image</h2>
        <div className="vp-grid-2">
          <div className="vp-field">
            <label className="vp-label">Image File * (JPG, PNG, WEBP, GIF — max 5MB)</label>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              required
              className="vp-input"
            />
          </div>
          <div className="vp-field">
            <label className="vp-label">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="vp-select"
            >
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="vp-field">
            <label className="vp-label">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Precision Core Pin Set"
              className="vp-input"
            />
          </div>
          <div className="vp-field">
            <label className="vp-label">Sort Order</label>
            <input
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(parseInt(e.target.value, 10) || 0)}
              className="vp-input"
            />
          </div>
          <div className="vp-field">
            <label className="vp-label">Alt Text</label>
            <input
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="Descriptive alt text for accessibility & SEO"
              className="vp-input"
            />
          </div>
          <div className="vp-field">
            <label className="vp-label">Caption</label>
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Caption displayed in gallery view"
              className="vp-input"
            />
          </div>
        </div>

        <label className="vp-check-row">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
          />
          <span>Publish immediately to public gallery</span>
        </label>

        <div>
          <button type="submit" disabled={uploading || isPending} className="vp-btn vp-btn-primary">
            <Upload size={15} /> {uploading ? "Uploading..." : "Upload Image"}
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
            <h2 className="vp-h2">Edit Gallery Item</h2>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="vp-btn vp-btn-secondary vp-btn-sm"
            >
              Cancel
            </button>
          </div>
          <div className="vp-grid-2">
            <div className="vp-field">
              <label className="vp-label">Replace Image (optional)</label>
              <input
                ref={editFileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="vp-input"
              />
            </div>
            <div className="vp-field">
              <label className="vp-label">Category</label>
              <select
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="vp-select"
              >
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="vp-field">
              <label className="vp-label">Title</label>
              <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="vp-input" />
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
            <div className="vp-field">
              <label className="vp-label">Alt Text</label>
              <input value={editAlt} onChange={(e) => setEditAlt(e.target.value)} className="vp-input" />
            </div>
            <div className="vp-field">
              <label className="vp-label">Caption</label>
              <input value={editCaption} onChange={(e) => setEditCaption(e.target.value)} className="vp-input" />
            </div>
          </div>
          <label className="vp-check-row">
            <input
              type="checkbox"
              checked={editIsPublished}
              onChange={(e) => setEditIsPublished(e.target.checked)}
            />
            <span>Published</span>
          </label>
          <div className="vp-flex" style={{ gap: 8 }}>
            <button type="submit" className="vp-btn vp-btn-primary">
              Save Changes
            </button>
            <button type="button" onClick={() => setEditingId(null)} className="vp-btn vp-btn-secondary">
              Close
            </button>
          </div>
        </form>
      )}

      {/* Filter & List */}
      <div className="vp-table-card">
        <div className="vp-flex-between" style={{ padding: "12px 16px", borderBottom: "1px solid var(--neutral-200)" }}>
          <div className="vp-flex" style={{ gap: 10 }}>
            <label htmlFor="gal-filter" className="vp-label" style={{ whiteSpace: "nowrap" }}>
              Category:
            </label>
            <select
              id="gal-filter"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="vp-select"
              style={{ width: "auto" }}
            >
              <option value="ALL">All Categories ({images.length})</option>
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <span className="vp-help">Drag rows or use arrows to reorder</span>
        </div>

        <div className="vp-table-wrap">
          <table className="vp-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Preview</th>
                <th>Title &amp; Category</th>
                <th>Alt / Caption</th>
                <th style={{ textAlign: "center" }}>Published</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={6} className="vp-empty">
                    No gallery images found.
                  </td>
                </tr>
              ) : (
                sorted.map((img, idx) => (
                  <tr
                    key={img.id}
                    draggable={filterCategory === "ALL"}
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDrop(idx)}
                  >
                    <td style={{ whiteSpace: "nowrap" }}>
                      <div className="vp-flex" style={{ gap: 4 }}>
                        {filterCategory === "ALL" && (
                          <>
                            <span className="vp-drag-handle" title="Drag to reorder">
                              ⋮⋮
                            </span>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveRow(idx, -1)}
                              className="vp-btn vp-btn-secondary vp-btn-sm"
                              title="Move up"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={idx === sorted.length - 1}
                              onClick={() => moveRow(idx, 1)}
                              className="vp-btn vp-btn-secondary vp-btn-sm"
                              title="Move down"
                            >
                              <ArrowDown size={12} />
                            </button>
                          </>
                        )}
                        <span className="vp-badge vp-badge-neutral vp-mono">{img.sortOrder}</span>
                      </div>
                    </td>
                    <td>
                      <div className="vp-thumb" style={{ width: 56, height: 56 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img.blobUrl} alt={img.alt || img.title || "Gallery"} />
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{img.title || "Untitled"}</div>
                      <span className="vp-badge vp-badge-blue" style={{ marginTop: 4 }}>
                        {img.category || "Gallery"}
                      </span>
                    </td>
                    <td style={{ maxWidth: 260 }}>
                      <div className="vp-help">Alt: {img.alt || "—"}</div>
                      <div className="vp-help">Caption: {img.caption || "—"}</div>
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() => handleToggle(img.id, img.isPublished)}
                        aria-label={img.isPublished ? "Unpublish" : "Publish"}
                        className={`vp-switch ${img.isPublished ? "on-green" : ""}`}
                      >
                        <span className="vp-switch-thumb" />
                      </button>
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <div className="vp-flex" style={{ justifyContent: "flex-end", gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => startEdit(img)}
                          className="vp-btn vp-btn-secondary vp-btn-sm"
                        >
                          <Edit3 size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(img.id)}
                          className="vp-btn vp-btn-danger-outline vp-btn-sm"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
