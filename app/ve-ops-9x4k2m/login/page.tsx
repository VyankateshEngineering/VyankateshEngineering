import Image from "next/image";
import { auth, signIn } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { Activity, Lock, ShieldCheck } from "lucide-react";
import { getPublicPortalPrefix, getSafePortalCallbackUrl } from "@/lib/admin-config";
import { headers } from "next/headers";
import { recordAuditEvent } from "@/lib/security/auditLog";
import { getClientIp } from "@/lib/security/rateLimiter";
import LoginFormClient from "./LoginFormClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Restricted Operations Portal",
  description: "Authorized operator access",
  robots: { index: false, follow: false },
};

export default async function PortalLoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const sp = searchParams ? await searchParams : undefined;
  const basePath = getPublicPortalPrefix();
  const safeCallback = getSafePortalCallbackUrl(sp?.callbackUrl, basePath);

  const session = await auth();
  const role = ((session?.user as { role?: string } | undefined)?.role ?? "").toLowerCase();
  if (session?.user && role === "admin") {
    redirect(safeCallback);
  }

  const hasError = !!sp?.error;

  async function authenticate(formData: FormData) {
    "use server";
    const bp = getPublicPortalPrefix();
    const cb = getSafePortalCallbackUrl(String(formData.get("callbackUrl") || bp), bp);

    const trap = String(formData.get("company_code") ?? "").trim();
    if (trap.length > 0) {
      const h = await headers();
      const ip = getClientIp(h);
      await recordAuditEvent({
        action: "LOGIN_HONEYPOT_TRAP",
        actor: String(formData.get("email") || "bot"),
        ip,
        userAgent: h.get("user-agent") || "unknown",
        status: "blocked",
        severity: "critical",
        details: "Automated bot triggered login honeypot field",
      });
      redirect(`${bp}/login?error=CredentialsSignin&callbackUrl=${encodeURIComponent(cb)}`);
    }

    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    if (!email || !password) {
      redirect(`${bp}/login?error=CredentialsSignin&callbackUrl=${encodeURIComponent(cb)}`);
    }

    try {
      await signIn("credentials", {
        email,
        password,
        redirectTo: cb,
      });
    } catch (err) {
      if (
        err instanceof Error &&
        (err as unknown as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")
      ) {
        throw err;
      }
      if (err instanceof AuthError) {
        redirect(`${bp}/login?error=CredentialsSignin&callbackUrl=${encodeURIComponent(cb)}`);
      }
      redirect(`${bp}/login?error=CredentialsSignin&callbackUrl=${encodeURIComponent(cb)}`);
    }
  }

  return (
    <div className="vp-login-shell">
      {/* Left Architectural Panel */}
      <aside className="vp-login-aside" aria-hidden="true">
        <div className="vp-login-brand">
          <div className="vp-login-brand-box">
            <Image
              src="/logo.png"
              alt="Vyankatesh Engineering"
              width={32}
              height={32}
              style={{ objectFit: "contain" }}
              priority
            />
          </div>
          <div>
            <div className="vp-sidebar-brand-title">Vyankatesh Engineering</div>
            <div className="vp-sidebar-brand-sub">Operations Control Center</div>
          </div>
        </div>

        <div className="vp-login-hero">
          <div className="vp-login-eyebrow">
            <ShieldCheck size={14} />
            <span>Private Management Plane</span>
          </div>
          <h2 className="vp-login-headline">
            Precision Catalog, Inquiries &amp; Security Control.
          </h2>
          <p className="vp-login-copy">
            Centralized operations portal for managing die casting product specifications, customer RFQs, gallery assets, and real-time site security telemetry.
          </p>
        </div>

        <div className="vp-login-metrics">
          <div className="vp-login-metric">
            <Lock size={16} style={{ color: "var(--primary-400)" }} />
            <div className="vp-login-metric-title">Encrypted Session</div>
            <div className="vp-login-metric-sub">httpOnly JWT • 8h TTL</div>
          </div>
          <div className="vp-login-metric">
            <ShieldCheck size={16} style={{ color: "#34d399" }} />
            <div className="vp-login-metric-title">Brute-Force Shield</div>
            <div className="vp-login-metric-sub">IP &amp; account lockout</div>
          </div>
          <div className="vp-login-metric">
            <Activity size={16} style={{ color: "#60a5fa" }} />
            <div className="vp-login-metric-title">Audit Logging</div>
            <div className="vp-login-metric-sub">All mutations traced</div>
          </div>
        </div>
      </aside>

      {/* Right Sign-In Form */}
      <main className="vp-login-main">
        <div className="vp-login-panel">
          <div className="vp-login-mobile-brand">
            <Image
              src="/logo.png"
              alt="Vyankatesh Engineering"
              width={32}
              height={32}
              style={{ objectFit: "contain" }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: "#0f172a" }}>
                Vyankatesh Engineering
              </div>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--primary-600)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Operations Console
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 22 }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "#047857",
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                padding: "3px 9px",
                borderRadius: 999,
                marginBottom: 12,
              }}
            >
              <span className="vp-status-dot" />
              Restricted Portal
            </div>
            <h1 className="vp-h1" style={{ fontSize: "1.45rem" }}>
              Operator Sign In
            </h1>
            <p className="vp-subtitle">
              Authenticate to access catalog, inquiries, and security settings.
            </p>
          </div>

          <LoginFormClient
            action={authenticate}
            callbackUrl={safeCallback}
            hasError={hasError}
          />

          <div
            style={{
              marginTop: 22,
              paddingTop: 16,
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: 11,
              color: "#64748b",
            }}
          >
            <span>CSRF &amp; Rate-Limit Active</span>
            <span>Authorized Personnel Only</span>
          </div>
        </div>
      </main>
    </div>
  );
}
