import { auth, signOut } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getPublicPortalPrefix } from "@/lib/admin-config";
import PortalShellClient from "./PortalShellClient";
import "./admin.css";

export const dynamic = "force-dynamic";

async function getNewInquiriesCount(): Promise<number> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return 0;

  try {
    const res = await fetch(`${url}/rest/v1/inquiries?select=id&status=eq.NEW`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!res.ok) return 0;
    const rows = await res.json();
    return Array.isArray(rows) ? rows.length : 0;
  } catch {
    return 0;
  }
}

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const basePath = getPublicPortalPrefix();
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "";
  const isLoginPage =
    pathname === `${basePath}/login` ||
    pathname.startsWith(`${basePath}/login/`) ||
    pathname.endsWith("/login");

  const session = await auth();
  const userRole = (
    (session?.user as { role?: string } | undefined)?.role ?? ""
  ).toLowerCase();
  const isAuthorized = !!session?.user && userRole === "admin";

  if (!isAuthorized) {
    if (isLoginPage) {
      return (
        <>
          <style
            dangerouslySetInnerHTML={{
              __html: `header[role="banner"], footer[role="contentinfo"]{display:none !important} #main-content{padding:0 !important}`,
            }}
          />
          {children}
        </>
      );
    }
    redirect(`${basePath}/login`);
  }

  if (isLoginPage) {
    redirect(basePath);
  }

  const userEmail = session.user?.email ?? "Operator";
  const newInquiriesCount = await getNewInquiriesCount();

  async function logoutAction() {
    "use server";
    const bp = getPublicPortalPrefix();
    await signOut({ redirectTo: `${bp}/login` });
  }

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `header[role="banner"], footer[role="contentinfo"]{display:none !important} #main-content{padding:0 !important; max-width:none !important}`,
        }}
      />
      <PortalShellClient
        basePath={basePath}
        serverPathname={pathname}
        userEmail={userEmail}
        newInquiriesCount={newInquiriesCount}
        logoutAction={logoutAction}
      >
        {children}
      </PortalShellClient>
    </>
  );
}
