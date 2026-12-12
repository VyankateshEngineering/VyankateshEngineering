import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/security/adminAuth";
import CompanyProfileClient from "./CompanyProfileClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Company Profile",
  robots: { index: false, follow: false },
};

export default async function PortalCompanyProfilePage() {
  await requireAdmin();

  let profile: Awaited<ReturnType<typeof prisma.companyProfile.findFirst>> = null;
  let dbError: string | null = null;
  try {
    profile = await prisma.companyProfile.findFirst({ orderBy: { createdAt: "asc" } });
  } catch {
    dbError = "Company profile database is currently unreachable or not yet migrated.";
  }

  const initialData = profile
    ? {
        id: profile.id,
        name: profile.name,
        description: profile.description,
        foundedYear: profile.foundedYear ?? null,
        address: profile.address as Record<string, string> | null,
        geo: profile.geo as Record<string, number> | null,
        contact: profile.contact as Record<string, string> | null,
        capabilities: profile.capabilities ?? [],
        processes: profile.processes as unknown as { title: string; desc?: string; description?: string }[] | null,
        industries: profile.industries ?? [],
      }
    : {
        id: "",
        name: "Vyankatesh Engineering",
        description:
          "Precision manufacturer of die casting tooling components — core pins, profile inserts, HPDC inserts, shot sleeves, sprue bushes, GDC dies, LPDC dies, and copper chills. Located in Waluj MIDC, Chhatrapati Sambhajinagar, Maharashtra.",
        foundedYear: 2003,
        address: {
          street: "C-252/3, Waluj MIDC",
          locality: "Chhatrapati Sambhajinagar",
          region: "Maharashtra",
          postalCode: "431136",
          country: "IN",
        },
        geo: { lat: 19.837878, lng: 75.246699 },
        contact: {
          email: "sales.vyankateshengg@gmail.com",
          phone: "",
          mapEmbedUrl: "https://maps.google.com/maps?q=19.837878,75.246699&z=15&output=embed",
        },
        capabilities: ["Precision CNC turning & milling", "VMC Machining", "Wire EDM & Sink EDM"],
        processes: [{ title: "CNC Machining", desc: "VMC + Turning" }],
        industries: ["Automotive", "General Engineering"],
      };

  return (
    <CompanyProfileClient
      initialData={initialData}
      isNew={!profile}
      dbError={dbError}
    />
  );
}
