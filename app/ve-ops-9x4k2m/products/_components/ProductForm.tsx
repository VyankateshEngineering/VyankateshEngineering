"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { applyOption2WatermarkToFile } from "@/lib/client/watermarkUpload";
import {
  createProduct,
  updateProduct,
  uploadProductImage,
  deleteProductImage,
  setPrimaryImage,
  reorderProductImages,
  updateProductImageMeta,
} from "../actions";

type Category = { id: string; name: string; slug: string };
type ProductImage = {
  id: string;
  blobUrl: string;
  alt: string | null;
  caption: string | null;
  sortOrder: number;
  isPrimary: boolean;
};
type ProductFAQ = { id?: string; question: string; answer: string; sortOrder: number };

type InitialData = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  overview: string | null;
  specs: Record<string, string> | null;
  features: string[];
  applications: string | null;
  applicationsList: string[];
  industries: string[];
  material: string | null;
  tolerance: string | null;
  surfaceFinish: string | null;
  customization: string | null;
  availableSizes: string | null;
  qualityNote: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  isPublished: boolean;
  isFeatured: boolean;
  sortOrder: number;
  images: ProductImage[];
  faqs: ProductFAQ[];
};

const TABS = [
  "Basic Information",
  "Specifications",
  "Features",
  "Applications & Industries",
  "Images",
  "FAQs",
  "SEO",
  "Publishing",
] as const;

type Tab = (typeof TABS)[number];

function slugify(v: string) {
  return v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function ProductForm({
  categories,
  initialData,
  mode,
  basePath,
}: {
  categories: Category[];
  initialData?: InitialData;
  mode: "create" | "edit";
  basePath: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("Basic Information");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [name, setName] = useState(initialData?.name ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(!!initialData?.slug);
  const [categoryId, setCategoryId] = useState(initialData?.categoryId ?? categories[0]?.id ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [overview, setOverview] = useState(initialData?.overview ?? "");

  const [specs, setSpecs] = useState<{ key: string; value: string }[]>(() => {
    if (initialData?.specs) {
      return Object.entries(initialData.specs).map(([k, v]) => ({ key: k, value: String(v) }));
    }
    return [{ key: "", value: "" }];
  });

  const [features, setFeatures] = useState<string[]>(initialData?.features?.length ? initialData.features : [""]);
  const [applications, setApplications] = useState(initialData?.applications ?? "");
  const [applicationsList, setApplicationsList] = useState<string[]>(initialData?.applicationsList ?? []);
  const [appInput, setAppInput] = useState("");
  const [industries, setIndustries] = useState<string[]>(initialData?.industries ?? []);
  const [industryInput, setIndustryInput] = useState("");

  const [images, setImages] = useState<ProductImage[]>(initialData?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [faqs, setFaqs] = useState<ProductFAQ[]>(
    initialData?.faqs?.length ? initialData.faqs : [{ question: "", answer: "", sortOrder: 0 }]
  );

  const [seoTitle, setSeoTitle] = useState(initialData?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(initialData?.seoDescription ?? "");

  const [isPublished, setIsPublished] = useState(initialData?.isPublished ?? true);
  const [isFeatured, setIsFeatured] = useState(initialData?.isFeatured ?? false);
  const [sortOrder, setSortOrder] = useState(initialData?.sortOrder ?? 0);

  const [material, setMaterial] = useState(initialData?.material ?? "");
  const [tolerance, setTolerance] = useState(initialData?.tolerance ?? "");
  const [surfaceFinish, setSurfaceFinish] = useState(initialData?.surfaceFinish ?? "");
  const [customization, setCustomization] = useState(initialData?.customization ?? "");
  const [availableSizes, setAvailableSizes] = useState(initialData?.availableSizes ?? "");
  const [qualityNote, setQualityNote] = useState(initialData?.qualityNote ?? "");

  useEffect(() => {
    if (!slugEdited) setSlug(slugify(name));
  }, [name, slugEdited]);

  const addSpec = () => setSpecs((s) => [...s, { key: "", value: "" }]);
  const updateSpec = (idx: number, field: "key" | "value", val: string) =>
    setSpecs((s) => s.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));
  const removeSpec = (idx: number) => setSpecs((s) => s.filter((_, i) => i !== idx));

  const addFeature = () => setFeatures((f) => [...f, ""]);
  const updateFeature = (idx: number, val: string) =>
    setFeatures((f) => f.map((it, i) => (i === idx ? val : it)));
  const removeFeature = (idx: number) => setFeatures((f) => f.filter((_, i) => i !== idx));

  const addAppTag = () => {
    const t = appInput.trim();
    if (!t) return;
    setApplicationsList((v) => [...v, t]);
    setAppInput("");
  };
  const removeAppTag = (idx: number) => setApplicationsList((v) => v.filter((_, i) => i !== idx));

  const addIndustryTag = () => {
    const t = industryInput.trim();
    if (!t) return;
    setIndustries((v) => [...v, t]);
    setIndustryInput("");
  };
  const removeIndustryTag = (idx: number) => setIndustries((v) => v.filter((_, i) => i !== idx));

  const addFaq = () => setFaqs((f) => [...f, { question: "", answer: "", sortOrder: f.length }]);
  const updateFaq = (idx: number, field: "question" | "answer", val: string) =>
    setFaqs((f) => f.map((it, i) => (i === idx ? { ...it, [field]: val } : it)));
  const removeFaq = (idx: number) => setFaqs((f) => f.filter((_, i) => i !== idx));

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (mode === "create" || !initialData) {
      setError("Save the product first before uploading images.");
      return;
    }
    setUploading(true);
    setError(null);
    for (const file of Array.from(files)) {
      if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
        setError(`File ${file.name}: Only JPG, PNG, WEBP, or GIF images are allowed.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError(`File ${file.name}: Maximum file size is 5MB.`);
        continue;
      }
      const watermarkedFile = await applyOption2WatermarkToFile(file);
      const fd = new FormData();
      fd.set("productId", initialData.id);
      fd.set("file", watermarkedFile);
      fd.set("alt", "");
      fd.set("caption", "");
      fd.set("isPrimary", images.length === 0 ? "true" : "false");
      try {
        const res = await uploadProductImage(fd);
        if (res?.success) {
          setImages((prev) => [...prev, res.image]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      }
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!window.confirm("Delete this product image?")) return;
    try {
      await deleteProductImage(imageId);
      setImages((prev) => prev.filter((im) => im.id !== imageId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const handleSetPrimary = async (imageId: string) => {
    if (mode === "create" || !initialData) return;
    try {
      await setPrimaryImage({ productId: initialData.id, imageId });
      setImages((prev) => prev.map((im) => ({ ...im, isPrimary: im.id === imageId })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Set primary failed");
    }
  };

  const handleImageMetaBlur = async (img: ProductImage) => {
    try {
      await updateProductImageMeta({ imageId: img.id, alt: img.alt, caption: img.caption });
    } catch {}
  };

  const handleImageDrop = async (dropIdx: number) => {
    if (dragIndex === null || dragIndex === dropIdx) {
      setDragIndex(null);
      return;
    }
    const newImages = [...images];
    const [moved] = newImages.splice(dragIndex, 1);
    newImages.splice(dropIdx, 0, moved);
    const reordered = newImages.map((im, idx) => ({ ...im, sortOrder: idx }));
    setImages(reordered);
    setDragIndex(null);
    if (mode === "edit" && initialData) {
      try {
        await reorderProductImages(
          initialData.id,
          reordered.map((im) => im.id)
        );
      } catch {}
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const specsRecord: Record<string, string> = {};
    specs.forEach((s) => {
      const k = s.key.trim();
      const v = s.value.trim();
      if (k) specsRecord[k] = v;
    });

    const payload = {
      name: name.trim(),
      slug: slug.trim() || slugify(name),
      categoryId,
      description: description.trim(),
      overview: overview.trim() || null,
      specs: Object.keys(specsRecord).length ? specsRecord : null,
      features: features.map((f) => f.trim()).filter(Boolean),
      applications: applications.trim() || null,
      applicationsList: applicationsList.filter(Boolean),
      industries: industries.filter(Boolean),
      material: material.trim() || null,
      tolerance: tolerance.trim() || null,
      surfaceFinish: surfaceFinish.trim() || null,
      customization: customization.trim() || null,
      availableSizes: availableSizes.trim() || null,
      qualityNote: qualityNote.trim() || null,
      seoTitle: seoTitle.trim() || null,
      seoDescription: seoDescription.trim() || null,
      isPublished,
      isFeatured,
      sortOrder: Number(sortOrder) || 0,
      faqs: faqs
        .filter((f) => f.question.trim() && f.answer.trim())
        .map((f, idx) => ({ question: f.question.trim(), answer: f.answer.trim(), sortOrder: idx })),
    };

    try {
      if (mode === "create") {
        const res = await createProduct(payload as unknown as FormData);
        if (res?.success) {
          setSuccess("Product created. Redirecting...");
          router.push(`${basePath}/products/${res.product.id}`);
          router.refresh();
        }
      } else if (initialData) {
        const res = await updateProduct(initialData.id, payload as unknown as FormData);
        if (res?.success) {
          setSuccess("Product saved and public pages updated.");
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

      <div className="vp-card">
        <div className="vp-tabs" role="tablist">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`vp-tab ${activeTab === tab ? "active" : ""}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Basic Information */}
        {activeTab === "Basic Information" && (
          <div className="vp-stack">
            <div className="vp-grid-2">
              <div className="vp-field">
                <label className="vp-label">Product Name *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Core Pin"
                  required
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
                  placeholder="core-pin"
                  required
                  pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                  className="vp-input vp-mono"
                />
                <span className="vp-help">Lowercase letters, numbers, and hyphens only.</span>
              </div>
            </div>

            <div className="vp-field">
              <label className="vp-label">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
                className="vp-select"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (/{c.slug})
                  </option>
                ))}
              </select>
            </div>

            <div className="vp-field">
              <label className="vp-label">Short Description *</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                required
                placeholder="Core pins used to create holes in die casting..."
                className="vp-textarea"
              />
            </div>

            <div className="vp-field">
              <label className="vp-label">Detailed Overview</label>
              <textarea
                value={overview}
                onChange={(e) => setOverview(e.target.value)}
                rows={4}
                placeholder="Standalone overview paragraph for the product detail page..."
                className="vp-textarea"
              />
            </div>

            <details className="vp-sub-box">
              <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                Manufacturing Details (Material, Tolerance, Finish, Sizes)
              </summary>
              <div className="vp-grid-2" style={{ marginTop: 14 }}>
                <div className="vp-field">
                  <label className="vp-label">Material</label>
                  <input value={material} onChange={(e) => setMaterial(e.target.value)} className="vp-input" placeholder="DIN 1.2344 / AISI H-13" />
                </div>
                <div className="vp-field">
                  <label className="vp-label">Dimensional Tolerance</label>
                  <input value={tolerance} onChange={(e) => setTolerance(e.target.value)} className="vp-input" placeholder="h6 to h8, ≤0.01mm..." />
                </div>
                <div className="vp-field">
                  <label className="vp-label">Surface Finish</label>
                  <input value={surfaceFinish} onChange={(e) => setSurfaceFinish(e.target.value)} className="vp-input" placeholder="Nitriding + PVD..." />
                </div>
                <div className="vp-field">
                  <label className="vp-label">Customization</label>
                  <input value={customization} onChange={(e) => setCustomization(e.target.value)} className="vp-input" placeholder="Custom to drawing" />
                </div>
                <div className="vp-field">
                  <label className="vp-label">Available Sizes</label>
                  <input value={availableSizes} onChange={(e) => setAvailableSizes(e.target.value)} className="vp-input" placeholder="2mm to 80mm" />
                </div>
                <div className="vp-field">
                  <label className="vp-label">Quality Assurance Note</label>
                  <input value={qualityNote} onChange={(e) => setQualityNote(e.target.value)} className="vp-input" placeholder="100% pre-dispatch inspection" />
                </div>
              </div>
            </details>
          </div>
        )}

        {/* Specifications */}
        {activeTab === "Specifications" && (
          <div className="vp-stack" style={{ gap: 12 }}>
            <p className="vp-help">Define key-value specification rows displayed on the product page.</p>
            {specs.map((s, idx) => (
              <div key={idx} className="vp-flex" style={{ gap: 8 }}>
                <input
                  placeholder="Specification (e.g. Material)"
                  value={s.key}
                  onChange={(e) => updateSpec(idx, "key", e.target.value)}
                  className="vp-input"
                />
                <input
                  placeholder="Value (e.g. DIN 1.2344 / AISI H-13)"
                  value={s.value}
                  onChange={(e) => updateSpec(idx, "value", e.target.value)}
                  className="vp-input"
                />
                <button type="button" onClick={() => removeSpec(idx)} className="vp-btn vp-btn-secondary vp-btn-sm">
                  Remove
                </button>
              </div>
            ))}
            <div>
              <button type="button" onClick={addSpec} className="vp-btn vp-btn-secondary vp-btn-sm">
                + Add Specification Row
              </button>
            </div>
          </div>
        )}

        {/* Features */}
        {activeTab === "Features" && (
          <div className="vp-stack" style={{ gap: 12 }}>
            <p className="vp-help">Key engineering features listed on the product page.</p>
            {features.map((f, idx) => (
              <div key={idx} className="vp-flex" style={{ gap: 8 }}>
                <input
                  value={f}
                  onChange={(e) => updateFeature(idx, e.target.value)}
                  placeholder="Manufactured from certified DIN 1.2344..."
                  className="vp-input"
                />
                <button type="button" onClick={() => removeFeature(idx)} className="vp-btn vp-btn-secondary vp-btn-sm">
                  Remove
                </button>
              </div>
            ))}
            <div>
              <button type="button" onClick={addFeature} className="vp-btn vp-btn-secondary vp-btn-sm">
                + Add Feature
              </button>
            </div>
          </div>
        )}

        {/* Applications & Industries */}
        {activeTab === "Applications & Industries" && (
          <div className="vp-stack">
            <div className="vp-field">
              <label className="vp-label">Applications Summary</label>
              <textarea
                value={applications}
                onChange={(e) => setApplications(e.target.value)}
                rows={2}
                placeholder="Core formations in automotive engine blocks..."
                className="vp-textarea"
              />
            </div>

            <div className="vp-field">
              <label className="vp-label">Application Tags</label>
              <div className="vp-flex" style={{ gap: 8 }}>
                <input
                  value={appInput}
                  onChange={(e) => setAppInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addAppTag();
                    }
                  }}
                  placeholder="Type application and press Enter"
                  className="vp-input"
                />
                <button type="button" onClick={addAppTag} className="vp-btn vp-btn-secondary">
                  Add
                </button>
              </div>
              <div className="vp-tags">
                {applicationsList.map((tag, idx) => (
                  <span key={idx} className="vp-tag">
                    {tag}
                    <button type="button" onClick={() => removeAppTag(idx)} aria-label={`Remove ${tag}`}>
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="vp-field">
              <label className="vp-label">Industries Served</label>
              <div className="vp-flex" style={{ gap: 8 }}>
                <input
                  value={industryInput}
                  onChange={(e) => setIndustryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addIndustryTag();
                    }
                  }}
                  placeholder="Type industry and press Enter (e.g. Automotive)"
                  className="vp-input"
                />
                <button type="button" onClick={addIndustryTag} className="vp-btn vp-btn-secondary">
                  Add
                </button>
              </div>
              <div className="vp-tags">
                {industries.map((tag, idx) => (
                  <span key={idx} className="vp-tag">
                    {tag}
                    <button type="button" onClick={() => removeIndustryTag(idx)} aria-label={`Remove ${tag}`}>
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Images */}
        {activeTab === "Images" && (
          <div className="vp-stack">
            {mode === "create" ? (
              <div className="vp-alert vp-alert-info">
                Save the product first to enable image uploads.
              </div>
            ) : (
              <>
                <div className="vp-field">
                  <label className="vp-label">Upload Product Images (JPG, PNG, WEBP, GIF — max 5MB each)</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="vp-input"
                  />
                  {uploading && <span className="vp-help">Uploading image securely...</span>}
                </div>

                {images.length === 0 ? (
                  <div className="vp-empty">No images uploaded for this product yet.</div>
                ) : (
                  <div className="vp-stack" style={{ gap: 12 }}>
                    {images
                      .slice()
                      .sort((a, b) => a.sortOrder - b.sortOrder)
                      .map((img, idx) => (
                        <div
                          key={img.id}
                          draggable
                          onDragStart={() => setDragIndex(idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => handleImageDrop(idx)}
                          className="vp-sub-box vp-flex"
                          style={{ gap: 14, alignItems: "flex-start" }}
                        >
                          <span className="vp-drag-handle" title="Drag to reorder">
                            ⋮⋮
                          </span>
                          <div className="vp-thumb" style={{ width: 72, height: 72 }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={img.blobUrl} alt={img.alt || name} />
                          </div>
                          <div className="vp-stack" style={{ flex: 1, gap: 8 }}>
                            <div className="vp-flex-between">
                              <label className="vp-check-row" style={{ fontSize: 13 }}>
                                <input
                                  type="radio"
                                  name="primary"
                                  checked={img.isPrimary}
                                  onChange={() => handleSetPrimary(img.id)}
                                />
                                <span>Primary Image</span>
                              </label>
                              <button
                                type="button"
                                onClick={() => handleDeleteImage(img.id)}
                                className="vp-btn vp-btn-danger-outline vp-btn-sm"
                              >
                                Delete
                              </button>
                            </div>
                            <input
                              value={img.alt ?? ""}
                              onChange={(e) =>
                                setImages((prev) =>
                                  prev.map((p) => (p.id === img.id ? { ...p, alt: e.target.value } : p))
                                )
                              }
                              onBlur={() => handleImageMetaBlur(img)}
                              placeholder="Image alt text"
                              className="vp-input"
                            />
                            <input
                              value={img.caption ?? ""}
                              onChange={(e) =>
                                setImages((prev) =>
                                  prev.map((p) => (p.id === img.id ? { ...p, caption: e.target.value } : p))
                                )
                              }
                              onBlur={() => handleImageMetaBlur(img)}
                              placeholder="Caption (optional)"
                              className="vp-input"
                            />
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* FAQs */}
        {activeTab === "FAQs" && (
          <div className="vp-stack" style={{ gap: 12 }}>
            {faqs.map((faq, idx) => (
              <div key={idx} className="vp-sub-box vp-stack" style={{ gap: 10 }}>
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
                  rows={3}
                  className="vp-textarea"
                />
              </div>
            ))}
            <div>
              <button type="button" onClick={addFaq} className="vp-btn vp-btn-secondary vp-btn-sm">
                + Add FAQ
              </button>
            </div>
          </div>
        )}

        {/* SEO */}
        {activeTab === "SEO" && (
          <div className="vp-stack">
            <div className="vp-field">
              <label className="vp-label">SEO Title (max 70 characters)</label>
              <input
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                maxLength={70}
                placeholder="Core Pin Manufacturer India | Vyankatesh Engineering"
                className="vp-input"
              />
              <span className="vp-help">{seoTitle.length}/70 characters</span>
            </div>
            <div className="vp-field">
              <label className="vp-label">SEO Description (max 320 characters)</label>
              <textarea
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                maxLength={320}
                rows={3}
                placeholder="Precision core pins manufactured from DIN 1.2344..."
                className="vp-textarea"
              />
              <span className="vp-help">{seoDescription.length}/320 characters</span>
            </div>
          </div>
        )}

        {/* Publishing */}
        {activeTab === "Publishing" && (
          <div className="vp-stack">
            <label className="vp-check-row">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              <span>Published on website and XML sitemap</span>
            </label>
            <label className="vp-check-row">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              <span>Featured product</span>
            </label>
            <div className="vp-field" style={{ maxWidth: 180 }}>
              <label className="vp-label">Sort Order</label>
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(parseInt(e.target.value, 10) || 0)}
                className="vp-input"
              />
            </div>
          </div>
        )}
      </div>

      <div className="vp-flex-wrap">
        <button type="submit" disabled={saving} className="vp-btn vp-btn-primary">
          {saving ? "Saving..." : mode === "create" ? "Create Product" : "Save Changes"}
        </button>
        <button
          type="button"
          onClick={() => router.push(`${basePath}/products`)}
          className="vp-btn vp-btn-secondary"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
