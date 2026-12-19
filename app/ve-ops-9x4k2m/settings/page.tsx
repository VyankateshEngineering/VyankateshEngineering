import { requireAdmin } from "@/lib/security/adminAuth";
import { getPublicPortalPrefix } from "@/lib/admin-config";
import { getRecentAuditEvents } from "@/lib/security/auditLog";
import SettingsClient from "./SettingsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Security & Settings",
  robots: { index: false, follow: false },
};

export default async function PortalSettingsPage() {
  const admin = await requireAdmin();
  const portalPath = getPublicPortalPrefix();
  const auditEvents = await getRecentAuditEvents(50);

  const integrations = {
    database: !!(process.env.DATABASE_URL || (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)),
    email: !!process.env.RESEND_API_KEY,
    captcha: !!(process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY && process.env.RECAPTCHA_SECRET_KEY),
    blobStorage: !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    customPortalPath: !!process.env.ADMIN_PORTAL_PATH,
  };

  return (
    <SettingsClient
      email={admin.email}
      portalPath={portalPath}
      integrations={integrations}
      auditEvents={auditEvents}
    />
  );
}
