"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Edit3, Trash2 } from "lucide-react";
import {
  deleteProduct,
  reorderProducts,
  toggleFeatured,
  togglePublish,
} from "./actions";

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  isPublished: boolean;
  isFeatured: boolean;
  sortOrder: number;
  categoryName: string;
  thumbUrl: string | null;
}

export default function ProductsTableClient({
  initialProducts,
  basePath,
}: {
  initialProducts: ProductListItem[];
  basePath: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<ProductListItem[]>(initialProducts);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const handleTogglePublish = async (id: string, current: boolean) => {
    setFeedback(null);
    try {
      const res = await togglePublish({ id, isPublished: !current });
      setItems((prev) =>
        prev.map((p) => (p.id === id ? { ...p, isPublished: res.isPublished } : p))
      );
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update publish status.",
      });
    }
  };

  const handleToggleFeatured = async (id: string, current: boolean) => {
    setFeedback(null);
    try {
      const res = await toggleFeatured({ id, isFeatured: !current });
      setItems((prev) =>
        prev.map((p) => (p.id === id ? { ...p, isFeatured: res.isFeatured } : p))
      );
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update featured status.",
      });
    }
  };

  const handleDelete = async (p: ProductListItem) => {
    if (!window.confirm(`Permanently delete "${p.name}" and its uploaded images?`)) return;
    setFeedback(null);
    try {
      await deleteProduct(p.id);
      setItems((prev) => prev.filter((item) => item.id !== p.id));
      setFeedback({ type: "success", text: `Deleted "${p.name}".` });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete product.",
      });
    }
  };

  const persistOrder = (next: ProductListItem[]) => {
    const updated = next.map((p, idx) => ({ ...p, sortOrder: idx }));
    setItems(updated);
    startTransition(async () => {
      try {
        await reorderProducts(updated.map((p) => p.id));
        setFeedback({ type: "success", text: "Product order saved." });
        router.refresh();
      } catch (err) {
        setFeedback({
          type: "error",
          text: err instanceof Error ? err.message : "Failed to reorder products.",
        });
      }
    });
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    persistOrder(next);
  };

  const handleDrop = (dropIdx: number) => {
    if (dragIdx === null || dragIdx === dropIdx) {
      setDragIdx(null);
      return;
    }
    const next = [...items];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(dropIdx, 0, moved);
    setDragIdx(null);
    persistOrder(next);
  };

  return (
    <div className="vp-stack" style={{ gap: 12 }}>
      {feedback && (
        <div className={`vp-alert ${feedback.type === "error" ? "vp-alert-error" : "vp-alert-success"}`}>
          {feedback.text}
        </div>
      )}

      <div className="vp-table-card">
        <div className="vp-table-wrap">
          <table className="vp-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Image</th>
                <th>Name / Slug</th>
                <th>Category</th>
                <th style={{ textAlign: "center" }}>Published</th>
                <th style={{ textAlign: "center" }}>Featured</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="vp-empty">
                    No products found.{" "}
                    <Link href={`${basePath}/products/new`} style={{ color: "#1a365d", fontWeight: 600 }}>
                      Create your first product
                    </Link>
                  </td>
                </tr>
              ) : (
                items.map((p, idx) => (
                  <tr
                    key={p.id}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDrop(idx)}
                  >
                    <td style={{ whiteSpace: "nowrap" }}>
                      <div className="vp-flex" style={{ gap: 4 }}>
                        <span className="vp-drag-handle" title="Drag to reorder">
                          ⋮⋮
                        </span>
                        <button
                          type="button"
                          disabled={isPending || idx === 0}
                          onClick={() => moveItem(idx, -1)}
                          className="vp-btn vp-btn-secondary vp-btn-sm"
                          title="Move up"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={isPending || idx === items.length - 1}
                          onClick={() => moveItem(idx, 1)}
                          className="vp-btn vp-btn-secondary vp-btn-sm"
                          title="Move down"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <span className="vp-badge vp-badge-neutral vp-mono">{p.sortOrder}</span>
                      </div>
                    </td>
                    <td>
                      <div className="vp-thumb">
                        {p.thumbUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.thumbUrl} alt={p.name} />
                        ) : (
                          <span className="vp-help" style={{ fontSize: 10 }}>
                            None
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{p.name}</div>
                      <div className="vp-help vp-mono">/{p.slug}</div>
                    </td>
                    <td>
                      <span className="vp-badge vp-badge-neutral">{p.categoryName}</span>
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(p.id, p.isPublished)}
                        aria-label={p.isPublished ? "Unpublish" : "Publish"}
                        className={`vp-switch ${p.isPublished ? "on-green" : ""}`}
                        title={p.isPublished ? "Published" : "Draft"}
                      >
                        <span className="vp-switch-thumb" />
                      </button>
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(p.id, p.isFeatured)}
                        aria-label={p.isFeatured ? "Unfeature" : "Feature"}
                        className={`vp-switch ${p.isFeatured ? "on-amber" : ""}`}
                        title={p.isFeatured ? "Featured" : "Standard"}
                      >
                        <span className="vp-switch-thumb" />
                      </button>
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <div className="vp-flex" style={{ justifyContent: "flex-end", gap: 6 }}>
                        <Link
                          href={`${basePath}/products/${p.id}`}
                          className="vp-btn vp-btn-secondary vp-btn-sm"
                        >
                          <Edit3 size={13} /> Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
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
