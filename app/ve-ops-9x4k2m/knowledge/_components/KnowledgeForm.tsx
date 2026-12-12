"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createKnowledgeArticle, updateKnowledgeArticle } from "../actions";

type ProductOption = { id: string; name: string; slug: string };
type FAQ = { question: string; answer: string; sortOrder: number };

type InitialData = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: unknown;
  coverBlobUrl: string | null;
  category: string | null;
  isPublished: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  faqs: FAQ[];
  relatedProductIds?: string[];
};

function slugify(v: string) {
  return v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function contentToString(content: unknown): string {
  if (content == null) return "";
  if (typeof content === "string") return content;
  try {
    if (typeof content === "object" && content !== null) {
      const obj = content as Record<string, unknown>;
      if (typeof obj.mdx === "string") return String(obj.mdx);
      if (typeof obj.body === "string") return String(obj.body);
      if (typeof obj.value === "string") return String(obj.value);
      return JSON.stringify(content, null, 2);
    }
    return String(content);
  } catch {
    return String(content);
  }
}

export default function KnowledgeForm({
  initialData,
  mode,
  products,
  categories,
  basePath,
}: {
  initialData?: InitialData;
  mode: "create" | "edit";
  products: ProductOption[];
  categories: string[];
  basePath: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(!!initialData?.slug);
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [excerpt, setExcerpt] = useState(initialData?.excerpt ?? "");
  const [content, setContent] = useState(contentToString(initialData?.content));
  const [coverBlobUrl, setCoverBlobUrl] = useState(initialData?.coverBlobUrl ?? "");
  const [category, setCategory] = useState(initialData?.category ?? categories[0] ?? "General");
  const [isPublished, setIsPublished] = useState(initialData?.isPublished ?? false);
  const [seoTitle, setSeoTitle] = useState(initialData?.seoTitle ?? "");
  const [seoDesc, setSeoDesc] = useState(initialData?.seoDescription ?? "");
  const [faqs, setFaqs] = useState<FAQ[]>(
    initialData?.faqs?.length ? initialData.faqs : [{ question: "", answer: "", sortOrder: 0 }]
  );
  const [relatedProductIds, setRelatedProductIds] = useState<string[]>(
    initialData?.relatedProductIds ?? []
  );
  const coverFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!slugEdited) setSlug(slugify(title));
  }, [title, slugEdited]);

  const addFaq = () => setFaqs((f) => [...f, { question: "", answer: "", sortOrder: f.length }]);
  const updateFaq = (idx: number, field: "question" | "answer", val: string) =>
    setFaqs((f) => f.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));
  const removeFaq = (idx: number) => setFaqs((f) => f.filter((_, i) => i !== idx));

  const toggleRelatedProduct = (id: string) => {
    setRelatedProductIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const contentValue = content.trim() || null;
    const finalSlug = slug.trim() || slugify(title);

    const fd = new FormData();
    fd.set("slug", finalSlug);
    fd.set("title", title.trim());
    fd.set("excerpt", excerpt.trim());
    fd.set("content", contentValue ?? "");
    fd.set("category", category);
    fd.set("isPublished", String(isPublished));
    fd.set("seoTitle", seoTitle.trim());
    fd.set("seoDescription", seoDesc.trim());
    fd.set(
      "faqs",
      JSON.stringify(
        faqs
          .filter((f) => f.question.trim() && f.answer.trim())
          .map((f, idx) => ({
            ...f,
            question: f.question.trim(),
            answer: f.answer.trim(),
            sortOrder: idx,
          }))
      )
    );
    fd.set("relatedProductIds", JSON.stringify(relatedProductIds));
    if (coverBlobUrl) fd.set("coverBlobUrl", coverBlobUrl);

    const coverFile = coverFileRef.current?.files?.[0];
    if (coverFile && coverFile.size > 0) {
      if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(coverFile.type)) {
        setError("Cover must be JPG, PNG, WEBP, or GIF.");
        setSaving(false);
        return;
      }
      if (coverFile.size > 5 * 1024 * 1024) {
        setError("Cover file must be 5MB or less.");
        setSaving(false);
        return;
      }
      fd.set("coverFile", coverFile);
    }

    try {
      if (mode === "create") {
        const res = await createKnowledgeArticle(fd);
        if (res.success) {
          setSuccess("Article created. Redirecting...");
          router.push(`${basePath}/knowledge/${res.article.id}`);
          router.refresh();
        }
      } else if (initialData) {
        const res = await updateKnowledgeArticle(initialData.id, fd);
        if (res.success) {
          setSuccess("Article updated.");
          if (res.article.coverBlobUrl) setCoverBlobUrl(res.article.coverBlobUrl);
          router.refresh();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="vp-stack">
      {error && <div className="vp-alert vp-alert-error">{error}</div>}
      {success && <div className="vp-alert vp-alert-success">{success}</div>}

      <div className="vp-card vp-stack">
        <div className="vp-grid-2">
          <div className="vp-field">
            <label className="vp-label">Title *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Understanding Die Casting Tolerances"
              className="vp-input"
            />
          </div>
          <div className="vp-field">
            <label className="vp-label">URL Slug *</label>
            <input
              value={slug}
              onChange={(e) => {
                setSlug(slugify(e.target.value));
                setSlugEdited(true);
              }}
              required
              pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
              placeholder="understanding-die-casting-tolerances"
              className="vp-input vp-mono"
            />
          </div>
        </div>

        <div className="vp-field">
          <label className="vp-label">Excerpt</label>
          <textarea
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            rows={2}
            placeholder="Short summary for listings and search previews..."
            className="vp-textarea"
            style={{ minHeight: 72 }}
          />
        </div>

        <div className="vp-field">
          <label className="vp-label">Content (Markdown / JSON)</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={10}
            placeholder="Write article body in Markdown or structured JSON..."
            className="vp-textarea vp-mono"
          />
        </div>

        <div className="vp-grid-2">
          <div className="vp-field">
            <label className="vp-label">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="vp-select">
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="vp-field">
            <label className="vp-label">Cover Image (JPG, PNG, WEBP, GIF — max 5MB)</label>
            <input
              ref={coverFileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="vp-input"
            />
            <input
              value={coverBlobUrl}
              onChange={(e) => setCoverBlobUrl(e.target.value)}
              placeholder="Or enter existing HTTPS cover image URL"
              className="vp-input vp-mono"
              style={{ marginTop: 6 }}
            />
          </div>
        </div>

        <div className="vp-grid-2">
          <div className="vp-field">
            <label className="vp-label">SEO Title (max 70)</label>
            <input
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              maxLength={70}
              placeholder="Article SEO title"
              className="vp-input"
            />
            <span className="vp-help">{seoTitle.length}/70 characters</span>
          </div>
          <div className="vp-field">
            <label className="vp-label">SEO Description (max 320)</label>
            <textarea
              value={seoDesc}
              onChange={(e) => setSeoDesc(e.target.value)}
              maxLength={320}
              rows={2}
              placeholder="Meta description..."
              className="vp-textarea"
              style={{ minHeight: 72 }}
            />
            <span className="vp-help">{seoDesc.length}/320 characters</span>
          </div>
        </div>

        <label className="vp-check-row">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
          />
          <span>Published</span>
        </label>

        <div className="vp-field">
          <label className="vp-label">Related Products ({relatedProductIds.length} selected)</label>
          <div className="vp-sub-box" style={{ maxHeight: 200, overflowY: "auto" }}>
            {products.length === 0 ? (
              <span className="vp-help">No products available.</span>
            ) : (
              <div className="vp-stack" style={{ gap: 6 }}>
                {products.map((p) => (
                  <label key={p.id} className="vp-check-row" style={{ fontSize: 13 }}>
                    <input
                      type="checkbox"
                      checked={relatedProductIds.includes(p.id)}
                      onChange={() => toggleRelatedProduct(p.id)}
                    />
                    <span>{p.name}</span>
                    <span className="vp-help vp-mono">({p.slug})</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="vp-stack" style={{ gap: 10 }}>
          <div className="vp-flex-between">
            <span className="vp-label">Article FAQs</span>
            <button type="button" onClick={addFaq} className="vp-btn vp-btn-secondary vp-btn-sm">
              + Add FAQ
            </button>
          </div>
          {faqs.map((faq, idx) => (
            <div key={idx} className="vp-sub-box vp-stack" style={{ gap: 8 }}>
              <div className="vp-flex-between">
                <span style={{ fontSize: 12, fontWeight: 700 }}>FAQ #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => removeFaq(idx)}
                  className="vp-btn vp-btn-danger-outline vp-btn-sm"
                >
                  Remove
                </button>
              </div>
              <input
                value={faq.question}
                onChange={(e) => updateFaq(idx, "question", e.target.value)}
                placeholder="Question"
                className="vp-input"
              />
              <textarea
                value={faq.answer}
                onChange={(e) => updateFaq(idx, "answer", e.target.value)}
                placeholder="Answer"
                rows={2}
                className="vp-textarea"
                style={{ minHeight: 70 }}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="vp-flex-wrap">
        <button type="submit" disabled={saving} className="vp-btn vp-btn-primary">
          {saving ? "Saving..." : mode === "create" ? "Create Article" : "Save Changes"}
        </button>
        <button
          type="button"
          onClick={() => router.push(`${basePath}/knowledge`)}
          className="vp-btn vp-btn-secondary"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
