import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/security/adminAuth";
import { getPublicPortalPrefix } from "@/lib/admin-config";
import { getRecentAuditEvents } from "@/lib/security/auditLog";
import {
  Mail,
  Package,
  FolderTree,
  Images,
  BookOpen,
  Building2,
  ShieldCheck,
  Plus,
  ArrowRight,
} from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Operations Dashboard",
  robots: { index: false, follow: false },
};

async function getInquiryStats(): Promise<{
  total: number;
  newCount: number;
  recent: Array<{
    id: string;
    name: string;
    email: string;
    requirement: string;
    status: string;
    created_at: string;
  }>;
}> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { total: 0, newCount: 0, recent: [] };

  try {
    const [res, countRes] = await Promise.all([
      fetch(
        `${url}/rest/v1/inquiries?select=id,name,email,requirement,status,created_at&order=created_at.desc&limit=5`,
        { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: "no-store" }
      ),
      fetch(`${url}/rest/v1/inquiries?select=id,status`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        cache: "no-store",
      }),
    ]);
    const recent = res.ok ? await res.json() : [];
    const all = countRes.ok ? await countRes.json() : [];
    const rows = Array.isArray(all) ? all : [];
    const newCount = rows.filter((r: { status?: string }) => r.status === "NEW").length;
    return {
      total: rows.length,
      newCount,
      recent: Array.isArray(recent) ? recent : [],
    };
  } catch {
    return { total: 0, newCount: 0, recent: [] };
  }
}

export default async function PortalDashboardPage() {
  const admin = await requireAdmin();
  const basePath = getPublicPortalPrefix();

  let productTotal = 0;
  let productPublished = 0;
  let categoryCount = 0;
  let galleryCount = 0;
  let knowledgeCount = 0;
  let dbReady = true;

  try {
    const [pTot, pPub, cCnt, gCnt, kCnt] = await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { isPublished: true } }),
      prisma.category.count(),
      prisma.galleryImage.count(),
      prisma.knowledgeArticle.count(),
    ]);
    productTotal = pTot;
    productPublished = pPub;
    categoryCount = cCnt;
    galleryCount = gCnt;
    knowledgeCount = kCnt;
  } catch {
    dbReady = false;
  }

  const [inquiryStats, recentAudit] = await Promise.all([
    getInquiryStats(),
    getRecentAuditEvents(6),
  ]);

  const modules = [
    {
      title: "Customer Inquiries",
      href: `${basePath}/inquiries`,
      desc: "Review RFQs, update lead statuses, and export records.",
      icon: Mail,
      tint: "amber",
    },
    {
      title: "Products Catalog",
      href: `${basePath}/products`,
      desc: "Manage technical specs, images, FAQs, SEO, and ordering.",
      icon: Package,
      tint: "blue",
    },
    {
      title: "Categories",
      href: `${basePath}/categories`,
      desc: "Organize product categories, slugs, and sort order.",
      icon: FolderTree,
      tint: "purple",
    },
    {
      title: "Parts Gallery",
      href: `${basePath}/gallery`,
      desc: "Upload, tag, publish, and reorder gallery photography.",
      icon: Images,
      tint: "green",
    },
    {
      title: "Knowledge Base",
      href: `${basePath}/knowledge`,
      desc: "Publish technical guides, FAQs, and AEO structured articles.",
      icon: BookOpen,
      tint: "blue",
    },
    {
      title: "Company Profile",
      href: `${basePath}/company-profile`,
      desc: "Update address, geo coordinates, capabilities, and processes.",
      icon: Building2,
      tint: "amber",
    },
    {
      title: "Security & Settings",
      href: `${basePath}/settings`,
      desc: "Monitor defense layers, audit logs, and rotate passphrases.",
      icon: ShieldCheck,
      tint: "green",
    },
  ];

  return (
    <div className="vp-stack">
      <div className="vp-page-header">
        <div>
          <h1 className="vp-h1">Operations Overview</h1>
          <p className="vp-subtitle">
            Welcome back, <strong>{admin.email}</strong>. Monitor incoming inquiries, catalog status, and security telemetry.
          </p>
        </div>
        <div className="vp-flex-wrap">
          <Link href={`${basePath}/products/new`} className="vp-btn vp-btn-primary">
            <Plus size={16} /> Add Product
          </Link>
          <Link href={`${basePath}/inquiries`} className="vp-btn vp-btn-secondary">
            Manage Inquiries
          </Link>
        </div>
      </div>

      {!dbReady && (
        <div className="vp-alert vp-alert-warn">
          <strong>Database Connection Notice:</strong> Primary catalog tables are currently unreachable or unseeded. The public website continues serving fallback data safely.
        </div>
      )}

      {/* Executive KPI Cards */}
      <div className="vp-grid-4">
        <div className="vp-card vp-stat-card">
          <div className="vp-stat-top">
            <span className="vp-stat-label">Customer Inquiries</span>
            <span className="vp-stat-icon amber">
              <Mail size={17} />
            </span>
          </div>
          <div className="vp-stat-value">{inquiryStats.total}</div>
          <div className="vp-stat-meta">
            <span className={`vp-badge ${inquiryStats.newCount > 0 ? "vp-badge-amber" : "vp-badge-green"}`}>
              {inquiryStats.newCount} New Pending
            </span>
          </div>
        </div>

        <div className="vp-card vp-stat-card">
          <div className="vp-stat-top">
            <span className="vp-stat-label">Products</span>
            <span className="vp-stat-icon blue">
              <Package size={17} />
            </span>
          </div>
          <div className="vp-stat-value">{productTotal}</div>
          <div className="vp-stat-meta">
            {productPublished} published • {categoryCount} categories
          </div>
        </div>

        <div className="vp-card vp-stat-card">
          <div className="vp-stat-top">
            <span className="vp-stat-label">Gallery Media</span>
            <span className="vp-stat-icon green">
              <Images size={17} />
            </span>
          </div>
          <div className="vp-stat-value">{galleryCount}</div>
          <div className="vp-stat-meta">Parts &amp; facility showcase</div>
        </div>

        <div className="vp-card vp-stat-card">
          <div className="vp-stat-top">
            <span className="vp-stat-label">Knowledge Articles</span>
            <span className="vp-stat-icon purple">
              <BookOpen size={17} />
            </span>
          </div>
          <div className="vp-stat-value">{knowledgeCount}</div>
          <div className="vp-stat-meta">Technical &amp; AEO entries</div>
        </div>
      </div>

      {/* Workspaces Grid */}
      <div className="vp-grid-3">
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <Link key={m.href} href={m.href} className="vp-card vp-card-hover">
              <div className="vp-flex-between" style={{ marginBottom: 10 }}>
                <div className="vp-flex" style={{ gap: 10 }}>
                  <span className={`vp-stat-icon ${m.tint}`}>
                    <Icon size={17} />
                  </span>
                  <h2 className="vp-h2">{m.title}</h2>
                </div>
                <ArrowRight size={15} style={{ color: "#94a3b8" }} />
              </div>
              <p className="vp-help" style={{ fontSize: "0.84rem" }}>
                {m.desc}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Live Streams */}
      <div className="vp-grid-2">
        <div className="vp-table-card">
          <div
            className="vp-flex-between"
            style={{ padding: "14px 16px", borderBottom: "1px solid #e2e8f0" }}
          >
            <h2 className="vp-h2">Recent Inquiries</h2>
            <Link href={`${basePath}/inquiries`} className="vp-btn vp-btn-secondary vp-btn-sm">
              View All
            </Link>
          </div>
          {inquiryStats.recent.length === 0 ? (
            <div className="vp-empty">No recent inquiries recorded.</div>
          ) : (
            <div className="vp-table-wrap">
              <table className="vp-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Requirement</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {inquiryStats.recent.map((inq) => (
                    <tr key={inq.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{inq.name}</div>
                        <div className="vp-help">{inq.email}</div>
                      </td>
                      <td>{inq.requirement}</td>
                      <td>
                        <span
                          className={`vp-badge ${
                            inq.status === "NEW"
                              ? "vp-badge-amber"
                              : inq.status === "CLOSED"
                              ? "vp-badge-green"
                              : "vp-badge-blue"
                          }`}
                        >
                          {inq.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="vp-table-card">
          <div
            className="vp-flex-between"
            style={{ padding: "14px 16px", borderBottom: "1px solid #e2e8f0" }}
          >
            <h2 className="vp-h2">Security Telemetry</h2>
            <Link href={`${basePath}/settings`} className="vp-btn vp-btn-secondary vp-btn-sm">
              Audit Log
            </Link>
          </div>
          {recentAudit.length === 0 ? (
            <div className="vp-empty">No security events captured yet.</div>
          ) : (
            <div className="vp-table-wrap">
              <table className="vp-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Actor / IP</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAudit.map((ev) => (
                    <tr key={ev.id}>
                      <td>
                        <div className="vp-mono" style={{ fontSize: 12, fontWeight: 600 }}>
                          {ev.action}
                        </div>
                        <div className="vp-help">
                          {new Date(ev.timestamp).toLocaleString("en-IN")}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: 12 }}>{ev.actor}</div>
                        <div className="vp-help vp-mono">{ev.ip}</div>
                      </td>
                      <td>
                        <span
                          className={`vp-badge ${
                            ev.status === "success"
                              ? "vp-badge-green"
                              : ev.status === "blocked"
                              ? "vp-badge-red"
                              : "vp-badge-amber"
                          }`}
                        >
                          {ev.status.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
