/**
 * Magic-byte file signature verification to prevent MIME spoofing,
 * polyglot uploads, and SVG-based Stored XSS.
 */

export type AllowedUploadCategory = "image" | "inquiry_attachment";

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_INQUIRY_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
]);

const MIME_EXTENSIONS: Record<string, string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "image/gif": [".gif"],
  "application/pdf": [".pdf"],
  "application/zip": [".zip"],
  "application/x-zip-compressed": [".zip"],
};

function hasAllowedExtension(filename: string | undefined, mime: string): boolean {
  if (!filename) return false;
  const lower = filename.trim().toLowerCase();
  const allowedExts = MIME_EXTENSIONS[mime];
  if (!allowedExts) return false;
  return allowedExts.some((ext) => lower.endsWith(ext));
}

function matchesMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;

  switch (mime) {
    case "image/jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case "image/png":
      return (
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    case "image/gif":
      return (
        buf[0] === 0x47 &&
        buf[1] === 0x49 &&
        buf[2] === 0x46 &&
        buf[3] === 0x38
      );
    case "image/webp":
      return (
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "application/pdf":
      return buf.subarray(0, 5).toString("ascii") === "%PDF-";
    case "application/zip":
    case "application/x-zip-compressed":
      return (
        buf[0] === 0x50 &&
        buf[1] === 0x4b &&
        ((buf[2] === 0x03 && buf[3] === 0x04) ||
          (buf[2] === 0x05 && buf[3] === 0x06) ||
          (buf[2] === 0x07 && buf[3] === 0x08))
      );
    default:
      return false;
  }
}

export async function validateUploadedFile(
  file: File,
  category: AllowedUploadCategory,
  maxBytes = 5 * 1024 * 1024
): Promise<{ valid: true; buffer: Buffer; mime: string } | { valid: false; error: string }> {
  if (!file || typeof file !== "object" || !("size" in file)) {
    return { valid: false, error: "File is required." };
  }
  if (file.size <= 0) {
    return { valid: false, error: "Empty file is not allowed." };
  }
  if (file.size > maxBytes) {
    return { valid: false, error: `File size exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB limit.` };
  }

  const claimedMime = (file.type || "").toLowerCase().trim();
  const allowedSet = category === "image" ? ALLOWED_IMAGE_MIMES : ALLOWED_INQUIRY_MIMES;

  if (!allowedSet.has(claimedMime)) {
    return {
      valid: false,
      error:
        category === "image"
          ? "Unsupported image format. Allowed: JPG, PNG, WEBP, GIF (SVG blocked for security)."
          : "Unsupported file type. Only PDF, JPG, PNG, WEBP, and ZIP are allowed.",
    };
  }

  if (file.name && !hasAllowedExtension(file.name, claimedMime)) {
    return {
      valid: false,
      error: "File extension does not match its declared file type.",
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!matchesMagicBytes(buffer, claimedMime)) {
    return {
      valid: false,
      error: "File content does not match its declared file type.",
    };
  }

  return { valid: true, buffer, mime: claimedMime };
}
