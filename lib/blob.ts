import "server-only";

import { randomUUID } from "crypto";
import { validateUploadedFile } from "@/lib/security/fileValidation";

const MEDIA_BUCKET = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "media";

let bucketEnsured = false;

function getSupabaseStorageConfig() {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!supabaseUrl || !serviceKey) {
    throw new Error(
      "Supabase Storage is not configured (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing).",
    );
  }
  return { supabaseUrl, serviceKey };
}

function sanitizeBlobPath(rawPath: string): string {
  const cleaned = rawPath
    .replace(/\\/g, "/")
    .replace(/\.\.+/g, "")
    .replace(/^\/+/, "")
    .replace(/[^a-zA-Z0-9/_\-.]/g, "");
  if (!cleaned) {
    throw new Error("Invalid media path");
  }
  return cleaned;
}

function extFromMime(mime: string): string {
  switch (mime) {
    case "image/png":
      return "png";
    case "image/jpeg":
      return "jpg";
    case "image/gif":
      return "gif";
    default:
      return "webp";
  }
}

async function ensurePublicBucket(supabaseUrl: string, serviceKey: string): Promise<void> {
  if (bucketEnsured) return;

  const checkRes = await fetch(`${supabaseUrl}/storage/v1/bucket/${encodeURIComponent(MEDIA_BUCKET)}`, {
    method: "GET",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
  });

  if (checkRes.ok) {
    bucketEnsured = true;
    return;
  }

  const createRes = await fetch(`${supabaseUrl}/storage/v1/bucket`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
    body: JSON.stringify({
      id: MEDIA_BUCKET,
      name: MEDIA_BUCKET,
      public: true,
    }),
  });

  if (createRes.ok || createRes.status === 409) {
    bucketEnsured = true;
    return;
  }

  const errText = await createRes.text().catch(() => "");
  throw new Error(`Failed to initialize Supabase media bucket (${createRes.status}): ${errText}`);
}

/**
 * Upload an image file to Supabase Storage.
 * - Validates MIME + magic bytes (JPG, PNG, WEBP, GIF; blocks SVG) and max 5MB
 * - Aligns object extension with validated MIME type
 * - Uses SUPABASE_SERVICE_ROLE_KEY server-only over HTTPS (no Vercel dependency)
 */
export async function uploadToBlob(file: File, path: string) {
  const checked = await validateUploadedFile(file, "image", 5 * 1024 * 1024);
  if (!checked.valid) {
    throw new Error(checked.error);
  }

  const { supabaseUrl, serviceKey } = getSupabaseStorageConfig();
  await ensurePublicBucket(supabaseUrl, serviceKey);

  const safePath = sanitizeBlobPath(path);
  const ext = extFromMime(checked.mime);
  const isFilePath = /\.(webp|png|jpe?g|gif)$/i.test(safePath);

  const finalPath = isFilePath
    ? safePath.replace(/\.(webp|png|jpe?g|gif)$/i, `.${ext}`)
    : `${safePath.replace(/\/$/, "")}/${randomUUID()}.${ext}`;

  const encodedPath = finalPath
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");

  const uploadRes = await fetch(
    `${supabaseUrl}/storage/v1/object/${encodeURIComponent(MEDIA_BUCKET)}/${encodedPath}`,
    {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": checked.mime,
        "x-upsert": "true",
      },
      body: new Uint8Array(checked.buffer),
    },
  );

  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => "");
    throw new Error(`Supabase Storage upload failed (${uploadRes.status}): ${errText}`);
  }

  const publicUrl = `${supabaseUrl}/storage/v1/object/public/${encodeURIComponent(MEDIA_BUCKET)}/${encodedPath}`;
  return {
    url: publicUrl,
    pathname: finalPath,
    contentType: checked.mime,
  };
}

export async function uploadToBlobWithSlug(file: File, slug: string) {
  const safeSlug = slug.replace(/[^a-z0-9-]/gi, "");
  const base = `products/${safeSlug}`;
  return uploadToBlob(file, base);
}

/**
 * Deletes an uploaded object from Supabase Storage by its public URL or object path.
 * Safely ignores local static paths (e.g. `/products/core-pin.png`) or external URLs.
 */
export async function deleteFromBlob(urlOrPath: string): Promise<void> {
  if (!urlOrPath || typeof urlOrPath !== "string") return;
  const trimmed = urlOrPath.trim();
  if (!trimmed || (trimmed.startsWith("/") && !trimmed.startsWith("//"))) {
    return;
  }

  const { supabaseUrl, serviceKey } = getSupabaseStorageConfig();
  const publicPrefix = `${supabaseUrl}/storage/v1/object/public/${MEDIA_BUCKET}/`;

  let objectKey: string;
  if (trimmed.startsWith(publicPrefix)) {
    objectKey = decodeURIComponent(trimmed.slice(publicPrefix.length).split("?")[0]);
  } else if (/^https?:\/\//i.test(trimmed)) {
    // External non-Supabase URL (e.g. legacy asset) — skip remote delete safely
    return;
  } else {
    objectKey = sanitizeBlobPath(trimmed);
  }

  if (!objectKey) return;

  const encodedPath = objectKey
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");

  await fetch(
    `${supabaseUrl}/storage/v1/object/${encodeURIComponent(MEDIA_BUCKET)}/${encodedPath}`,
    {
      method: "DELETE",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    },
  );
}
