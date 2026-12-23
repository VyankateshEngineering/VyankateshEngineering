import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { z } from 'zod';
import { serverEnv } from '@/lib/validations/env';
import { settings } from '@/data/settings';
import { verifyCaptcha } from '@/lib/security/captcha';
import { sanitizeInput, stripHeaderInjection, verifySameOriginRequest } from '@/lib/security/sanitize';
import { rateLimit, getClientIp } from '@/lib/security/rateLimiter';
import { validateUploadedFile } from '@/lib/security/fileValidation';
import { recordAuditEvent } from '@/lib/security/auditLog';
import {
  CATALOGUE_COOKIE_NAME,
  CATALOGUE_DOWNLOAD_API,
  CATALOGUE_UNLOCK_TTL_SECONDS,
  createCatalogueUnlockToken,
} from '@/lib/security/catalogueGate';

/* ── Constants ── */

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const DEDUP_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

/* ── Zod schema (module-scope, created once) ── */

const inquirySchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name is too long'),
  email: z
    .string()
    .email('Please enter a valid email address')
    .max(254, 'Email is too long'),
  companyName: z.string().max(200, 'Company name is too long').optional(),
  requirement: z
    .string()
    .min(2, 'Please select a product requirement')
    .max(200, 'Requirement text is too long'),
  message: z
    .string()
    .min(10, 'Message must be at least 10 characters')
    .max(5000, 'Message is too long'),
  captchaToken: z.string().min(1, 'Captcha verification is required'),
});

/* ── Deduplication cache ── */

const dedupCache = new Map<string, number>();

function cleanupDedupCache(): void {
  const now = Date.now();
  if (dedupCache.size > 500) {
    dedupCache.clear();
    return;
  }
  for (const [key, timestamp] of dedupCache) {
    if (now - timestamp > DEDUP_WINDOW_MS) {
      dedupCache.delete(key);
    }
  }
}

/* ── Helpers ── */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^\w\s.\-()]/gi, '_').slice(0, 200);
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

async function attachCatalogueUnlockCookie(req: Request, res: NextResponse): Promise<NextResponse> {
  try {
    const token = await createCatalogueUnlockToken();
    const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const isHttps = req.url.startsWith('https://') || forwardedProto === 'https';
    res.cookies.set(CATALOGUE_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/',
      maxAge: CATALOGUE_UNLOCK_TTL_SECONDS,
    });
  } catch (err) {
    console.error('[Inquiries] Could not issue catalogue unlock cookie:', err);
  }
  return res;
}

/* ── Route handler ── */

export async function POST(req: Request) {
  try {
    // 0. Block cross-site CSRF submissions and oversized multipart payloads
    if (!verifySameOriginRequest(req)) {
      return jsonError('Cross-origin inquiry submissions are not allowed.', 403);
    }

    const contentLength = Number(req.headers.get('content-length') || '0');
    if (Number.isFinite(contentLength) && contentLength > 6.5 * 1024 * 1024) {
      return jsonError('Payload exceeds the maximum allowed upload size.', 413);
    }

    // 1. Rate limiting (defense in depth — middleware also limits)
    const ip = getClientIp(req.headers);

    if (process.env.NODE_ENV === 'production') {
      const allowed = rateLimit(ip, 10, 15 * 60 * 1000); // Allow 10 requests per 15 minutes to avoid blocking shared IPs
      if (!allowed) {
        return jsonError('Too many requests. Please try again after 15 minutes.', 429);
      }
    }

    // 2. Parse form data
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return jsonError('Invalid form data.', 400);
    }

    // 3. Extract and trim values + honeypot check
    const honeypot = String(formData.get('website') ?? '').trim();
    if (honeypot.length > 0) {
      await recordAuditEvent({
        action: 'INQUIRY_HONEYPOT_TRAP',
        actor: 'anonymous',
        ip,
        userAgent: req.headers.get('user-agent') || 'unknown',
        status: 'blocked',
        severity: 'warn',
        details: 'Bot filled hidden honeypot field on inquiry form',
      });
      return NextResponse.json(
        { success: true, message: 'Inquiry processed successfully' },
        { status: 201 },
      );
    }

    const rawName = String(formData.get('name') ?? '').trim();
    const rawEmail = String(formData.get('email') ?? '').trim().toLowerCase();
    const rawCompanyName = String(formData.get('companyName') ?? '').trim();
    const rawRequirement = String(formData.get('requirement') ?? '').trim();
    const rawMessage = String(formData.get('message') ?? '').trim();
    const rawCaptchaToken = String(formData.get('captchaToken') ?? '').trim();

    // 5. Validate with Zod
    const parsed = inquirySchema.safeParse({
      name: rawName,
      email: rawEmail,
      companyName: rawCompanyName || undefined,
      requirement: rawRequirement,
      message: rawMessage,
      captchaToken: rawCaptchaToken,
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field && !fieldErrors[String(field)]) {
          fieldErrors[String(field)] = issue.message;
        }
      }
      return NextResponse.json(
        { error: 'Please fix the following errors.', details: fieldErrors },
        { status: 400 },
      );
    }

    // 6. CAPTCHA verification
    const isHuman = await verifyCaptcha(rawCaptchaToken);
    if (!isHuman) {
      return jsonError('CAPTCHA verification failed. Please try again.', 403);
    }

    // 7. Sanitize all inputs & prevent header injection
    const cleanName = stripHeaderInjection(sanitizeInput(rawName));
    const cleanEmail = stripHeaderInjection(sanitizeInput(rawEmail));
    const cleanCompanyName = rawCompanyName ? stripHeaderInjection(sanitizeInput(rawCompanyName)) : '';
    const cleanRequirement = stripHeaderInjection(sanitizeInput(rawRequirement));
    const cleanMessage = sanitizeInput(rawMessage).replace(/\0/g, '').trim();

    if (process.env.NODE_ENV === 'production') {
      const emailAllowed = rateLimit(`inq-email:${cleanEmail}`, 5, 15 * 60 * 1000);
      if (!emailAllowed) {
        return jsonError('Too many inquiries submitted for this email. Please try again shortly.', 429);
      }
    }

    // 8. Deduplication check
    const dedupKey = `${cleanEmail}|${cleanRequirement}|${cleanMessage.slice(0, 50)}`;
    const lastSent = dedupCache.get(dedupKey);
    if (lastSent && Date.now() - lastSent < DEDUP_WINDOW_MS) {
      // Silently accept to prevent user confusion and keep catalogue unlocked
      const res = NextResponse.json(
        {
          success: true,
          message: 'Inquiry processed successfully',
          catalogueUnlocked: true,
          catalogueDownloadUrl: CATALOGUE_DOWNLOAD_API,
        },
        { status: 201 },
      );
      return attachCatalogueUnlockCookie(req, res);
    }

    // 9. Process file attachment with magic-byte validation
    const file = formData.get('file') as File | null;
    const attachments: Array<{ filename: string; content: Buffer }> = [];

    if (file && file.size > 0) {
      const checked = await validateUploadedFile(file, 'inquiry_attachment', MAX_FILE_SIZE);
      if (!checked.valid) {
        return jsonError(checked.error, 400);
      }

      attachments.push({
        filename: sanitizeFilename(file.name),
        content: checked.buffer,
      });
    }

    // 10. Build email content with escaped HTML
    const emailHtml = `
      <h3>New Customer Inquiry</h3>
      <p><strong>Name:</strong> ${escapeHtml(cleanName)}</p>
      <p><strong>Email:</strong> ${escapeHtml(cleanEmail)}</p>
      <p><strong>Company:</strong> ${escapeHtml(cleanCompanyName || 'N/A')}</p>
      <p><strong>Product Requirement:</strong> ${escapeHtml(cleanRequirement)}</p>
      <br/>
      <p><strong>Message:</strong></p>
      <p style="white-space: pre-wrap; background: #f5f5f5; padding: 15px; border-radius: 8px;">${escapeHtml(cleanMessage)}</p>
    `.trim();

    // 11. Send email (non-blocking failure so inquiry is not lost if email provider has limits)
    let emailSent = false;
    if (serverEnv.RESEND_API_KEY) {
      try {
        const resend = new Resend(serverEnv.RESEND_API_KEY);
        const { error: sendError } = await resend.emails.send({
          from: `${settings.companyName} Inquiries <${serverEnv.RESEND_FROM_EMAIL}>`,
          to: serverEnv.CONTACT_EMAIL,
          replyTo: cleanEmail,
          subject: `[Inquiry] ${cleanRequirement} from ${cleanName}`,
          html: emailHtml,
          attachments,
        });

        if (sendError) {
          console.error('[Inquiries] Resend API error:', sendError);
        } else {
          emailSent = true;
        }
      } catch (mailErr) {
        console.error('[Inquiries] Resend unexpected error:', mailErr);
      }
    } else {
      console.warn('[Inquiries] RESEND_API_KEY not configured. Email delivery skipped.');
    }

    // 12. Save inquiry to Supabase PostgreSQL database
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseKey) {
      try {
        const dbRes = await fetch(`${supabaseUrl}/rest/v1/inquiries`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Prefer': 'return=minimal',
          },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            company_name: cleanCompanyName || null,
            requirement: cleanRequirement,
            message: cleanMessage,
            status: 'NEW',
          }),
        });
        if (!dbRes.ok) {
          console.error('[Inquiries] Supabase insert failed with status:', dbRes.status, await dbRes.text());
        }
      } catch (dbErr) {
        console.error('[Inquiries] Supabase insert error:', dbErr);
      }
    }

    // 13. Update deduplication cache
    dedupCache.set(dedupKey, Date.now());
    cleanupDedupCache();

    const res = NextResponse.json(
      {
        success: true,
        message: 'Inquiry submitted successfully',
        emailSent,
        catalogueUnlocked: true,
        catalogueDownloadUrl: CATALOGUE_DOWNLOAD_API,
      },
      { status: 201 },
    );
    return attachCatalogueUnlockCookie(req, res);
  } catch (error) {
    console.error('[Inquiries] Unhandled error:', error);
    return jsonError('An unexpected error occurred. Please try again later.', 500);
  }
}
