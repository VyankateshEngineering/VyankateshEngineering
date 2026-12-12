"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Mail,
  Package,
  FolderTree,
  Images,
  BookOpen,
  Building2,
  ShieldCheck,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Plus,
  type LucideIcon,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  badge?: number;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

interface PortalShellClientProps {
  basePath: string;
  serverPathname: string;
  userEmail: string;
  newInquiriesCount: number;
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
}

export default function PortalShellClient({
  basePath,
  serverPathname,
  userEmail,
  newInquiriesCount,
  logoutAction,
  children,
}: PortalShellClientProps) {
  const clientPath = usePathname();
  const pathname = clientPath || serverPathname;
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const groups: NavGroup[] = [
    {
      label: "Overview",
      items: [
        { href: basePath, label: "Dashboard", icon: LayoutDashboard, exact: true },
        {
          href: `${basePath}/inquiries`,
          label: "Inquiries",
          icon: Mail,
          badge: newInquiriesCount > 0 ? newInquiriesCount : undefined,
        },
      ],
    },
    {
      label: "Catalog & Media",
      items: [
        { href: `${basePath}/products`, label: "Products", icon: Package },
        { href: `${basePath}/categories`, label: "Categories", icon: FolderTree },
        { href: `${basePath}/gallery`, label: "Gallery", icon: Images },
      ],
    },
    {
      label: "Content & Brand",
      items: [
        { href: `${basePath}/knowledge`, label: "Knowledge Base", icon: BookOpen },
        { href: `${basePath}/company-profile`, label: "Company Profile", icon: Building2 },
      ],
    },
    {
      label: "System",
      items: [
        { href: `${basePath}/settings`, label: "Security & Settings", icon: ShieldCheck },
      ],
    },
  ];

  const allItems = groups.flatMap((g) => g.items);
  const currentTitle =
    allItems.find((item) =>
      item.exact
        ? pathname === item.href || pathname === "/ve-ops-9x4k2m"
        : pathname.startsWith(item.href)
    )?.label ?? "Operations Console";

  const renderNav = (onNavigate?: () => void) => (
    <nav className="vp-nav" aria-label="Operations Navigation">
      {groups.map((group) => (
        <div key={group.label} className="vp-nav-group">
          <div className="vp-nav-group-label">{group.label}</div>
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? pathname === item.href || pathname === "/ve-ops-9x4k2m"
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`vp-nav-link ${isActive ? "active" : ""}`}
              >
                <span className="vp-nav-link-inner">
                  <Icon size={16} aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="vp-nav-count">{item.badge}</span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const renderFooter = () => (
    <div className="vp-sidebar-footer">
      <div className="vp-user-card">
        <div className="vp-user-email" title={userEmail}>
          {userEmail}
        </div>
        <div className="vp-user-role">
          <span className="vp-status-dot" aria-hidden="true" />
          <span>Verified Operator</span>
        </div>
      </div>

      <form action={logoutAction}>
        <button type="submit" className="vp-btn vp-btn-accent" style={{ width: "100%" }}>
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </form>
    </div>
  );

  return (
    <div className="vp-shell">
      {/* Desktop Sidebar */}
      <aside className="vp-sidebar">
        <div className="vp-sidebar-brand">
          <div className="vp-sidebar-logo-wrap">
            <Image
              src="/logo.png"
              alt="Vyankatesh Engineering"
              width={28}
              height={28}
              style={{ objectFit: "contain" }}
            />
          </div>
          <div>
            <div className="vp-sidebar-brand-title">Vyankatesh</div>
            <div className="vp-sidebar-brand-sub">Operations Console</div>
          </div>
        </div>
        {renderNav()}
        {renderFooter()}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="vp-drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <div className="vp-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="vp-sidebar-brand" style={{ justifyContent: "space-between" }}>
              <div className="vp-flex" style={{ gap: 10 }}>
                <div className="vp-sidebar-logo-wrap">
                  <Image
                    src="/logo.png"
                    alt="Vyankatesh Engineering"
                    width={26}
                    height={26}
                    style={{ objectFit: "contain" }}
                  />
                </div>
                <div>
                  <div className="vp-sidebar-brand-title">Vyankatesh</div>
                  <div className="vp-sidebar-brand-sub">Operations</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation"
                style={{
                  background: "rgba(255,255,255,0.08)",
                  color: "#f8fafc",
                  borderRadius: 8,
                  width: 34,
                  height: 34,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={18} />
              </button>
            </div>
            {renderNav(() => setDrawerOpen(false))}
            {renderFooter()}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="vp-main-wrap">
        <header className="vp-topbar">
          <div className="vp-topbar-left">
            <button
              type="button"
              className="vp-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <div className="vp-topbar-crumb">
              <span>{currentTitle}</span>
            </div>
          </div>

          <div className="vp-topbar-actions">
            <span className="vp-security-pill">
              <span className="vp-status-dot" />
              Hardened Session
            </span>
            <Link href={`${basePath}/products/new`} className="vp-btn vp-btn-primary vp-btn-sm">
              <Plus size={14} /> New Product
            </Link>
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="vp-btn vp-btn-secondary vp-btn-sm"
            >
              <ExternalLink size={14} /> Public Site
            </Link>
          </div>
        </header>

        <main className="vp-main">
          <div className="vp-container">{children}</div>
        </main>
      </div>
    </div>
  );
}
