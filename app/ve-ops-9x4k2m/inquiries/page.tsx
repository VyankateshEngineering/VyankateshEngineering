import { requireAdmin } from "@/lib/security/adminAuth";
import InquiriesClient, { type InquiryRow } from "./InquiriesClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Customer Inquiries",
  robots: { index: false, follow: false },
};

async function getInquiries(): Promise<{ inquiries: InquiryRow[]; error?: string }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    return {
      inquiries: [],
      error: "Supabase service credentials are not configured on the server.",
    };
  }

  try {
    const res = await fetch(`${url}/rest/v1/inquiries?order=created_at.desc`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        inquiries: [],
        error: `Unable to load inquiries (HTTP ${res.status}). Verify database permissions.`,
      };
    }

    const data = await res.json();
    return { inquiries: Array.isArray(data) ? data : [] };
  } catch {
    return {
      inquiries: [],
      error: "Failed to connect to the inquiry database.",
    };
  }
}

export default async function PortalInquiriesPage() {
  await requireAdmin();
  const { inquiries, error } = await getInquiries();

  return <InquiriesClient initialInquiries={inquiries} dbError={error} />;
}
