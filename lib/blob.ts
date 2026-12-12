import "server-only";

import { put } from "@vercel/blob";
import { randomUUID } from "crypto";
import { validateUploadedFile } from "@/lib/security/fileValidation";

function sanitizeBlobPath(rawPath: string): string {
  const cleaned = rawPath
    .replace(/\\/g, "/")
    .replace(/\.\.+/g, "")
    .replace(/^\/+/, "")
    .replace(/[^a-zA-Z0-9/_\-.]/g, "");
  if (!cleaned) {
    throw new Error("Invalid blob path");
  }
  return cleaned;
}

/**
 * Upload an image file to Vercel Blob Store.
 * - Validates MIME + magic bytes (JPG, PNG, WEBP, GIF; blocks SVG) and max 5MB
 * - Generates path as `products/{slug}/{uuid}.webp` if basePath is a folder
 * - Uses BLOB_READ_WRITE_TOKEN server-only via @vercel/blob `put`
 */
export async function uploadToBlob(file: File, path: string) {
  const checked = await validateUploadedFile(file, "image", 5 * 1024 * 1024);
  if (!checked.valid) {
    throw new Error(checked.error);
  }

  const safePath = sanitizeBlobPath(path);
  let finalPath = safePath;
  const isFilePath = /\.(webp|png|jpe?g|gif)$/i.test(safePath);
  if (!isFilePath) {
    const uuid = randomUUID();
    const normalized = safePath.replace(/\/$/, "");
    const ext =
      checked.mime === "image/png"
        ? "png"
        : checked.mime === "image/jpeg"
        ? "jpg"
        : checked.mime === "image/gif"
        ? "gif"
        : "webp";
    finalPath = `${normalized}/${uuid}.${ext}`;
  }

  const blob = await put(finalPath, checked.buffer, {
    access: "public",
    contentType: checked.mime,
    addRandomSuffix: false,
  });

  return blob;
}

export async function uploadToBlobWithSlug(file: File, slug: string) {
  const safeSlug = slug.replace(/[^a-z0-9-]/gi, "");
  const base = `products/${safeSlug}`;
  return uploadToBlob(file, base);
}
