"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Edit3, Trash2 } from "lucide-react";
import { deleteKnowledgeArticle, toggleKnowledgePublish } from "./actions";

export interface KnowledgeArticleItem {
  id: string;
  title: string;
  slug: string;
  category: string | null;
  isPublished: boolean;
  excerpt: string | null;
  coverBlobUrl: string | null;
  faqCount: number;
}

export default function KnowledgeTableClient({
  initialArticles,
  basePath,
}: {
  initialArticles: KnowledgeArticleItem[];
  basePath: string;
}) {
  const router = useRouter();
  const [articles, setArticles] = useState<KnowledgeArticleItem[]>(initialArticles);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const handleToggle = async (id: string, current: boolean) => {
    setFeedback(null);
    try {
      const res = await toggleKnowledgePublish({ id, isPublished: !current });
      setArticles((prev) =>
        prev.map((a) => (a.id === id ? { ...a, isPublished: res.isPublished } : a))
      );
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to toggle publish status.",
      });
    }
  };

  const handleDelete = async (article: KnowledgeArticleItem) => {
    if (!window.confirm(`Permanently delete article "${article.title}"?`)) return;
    setFeedback(null);
    try {
      await deleteKnowledgeArticle(article.id);
      setArticles((prev) => prev.filter((a) => a.id !== article.id));
      setFeedback({ type: "success", text: `Deleted "${article.title}".` });
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete article.",
      });
    }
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
                <th>Cover</th>
                <th>Title / Slug</th>
                <th>Category</th>
                <th style={{ textAlign: "center" }}>Published</th>
                <th style={{ textAlign: "center" }}>FAQs</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {articles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="vp-empty">
                    No knowledge articles yet.{" "}
                    <Link href={`${basePath}/knowledge/new`} style={{ color: "#1a365d", fontWeight: 600 }}>
                      Create an article
                    </Link>
                  </td>
                </tr>
              ) : (
                articles.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="vp-thumb" style={{ width: 64, height: 42 }}>
                        {a.coverBlobUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={a.coverBlobUrl} alt={a.title} />
                        ) : (
                          <span className="vp-help" style={{ fontSize: 10 }}>
                            None
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{a.title}</div>
                      <div className="vp-help vp-mono">/{a.slug}</div>
                      {a.excerpt && (
                        <div className="vp-help" style={{ maxWidth: 320, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {a.excerpt}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="vp-badge vp-badge-neutral">{a.category || "—"}</span>
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() => handleToggle(a.id, a.isPublished)}
                        aria-label={a.isPublished ? "Unpublish" : "Publish"}
                        className={`vp-switch ${a.isPublished ? "on-green" : ""}`}
                      >
                        <span className="vp-switch-thumb" />
                      </button>
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <span className="vp-badge vp-badge-neutral vp-mono">{a.faqCount}</span>
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <div className="vp-flex" style={{ justifyContent: "flex-end", gap: 6 }}>
                        <Link
                          href={`${basePath}/knowledge/${a.id}`}
                          className="vp-btn vp-btn-secondary vp-btn-sm"
                        >
                          <Edit3 size={13} /> Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(a)}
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
