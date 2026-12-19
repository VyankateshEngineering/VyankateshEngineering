"use client";

import { useState } from "react";
import { ShieldCheck, Lock, CheckCircle2, AlertTriangle } from "lucide-react";
import type { AuditEvent } from "@/lib/security/auditLog";
import { changeAdminPassword } from "./actions";

export interface IntegrationStatus {
  database: boolean;
  email: boolean;
  captcha: boolean;
  blobStorage: boolean;
  customPortalPath: boolean;
}

export default function SettingsClient({
  email,
  portalPath,
  integrations,
  auditEvents,
}: {
  email: string;
  portalPath: string;
  integrations: IntegrationStatus;
  auditEvents: AuditEvent[];
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [generatedHash, setGeneratedHash] = useState<string | null>(null);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    setGeneratedHash(null);

    try {
      const res = await changeAdminPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setSuccess(res.message);
      if (res.generatedHash) {
        setGeneratedHash(res.generatedHash);
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update passphrase.");
    } finally {
      setSaving(false);
    }
  };

  const securityControls = [
    { label: "Stealth Disguised Portal Route", active: true, detail: `Active at ${portalPath}` },
    { label: "Scanner & /admin Probe 404 Traps", active: true, detail: "Common admin & CMS paths return opaque 404" },
    { label: "Brute-Force Lockout & Backoff", active: true, detail: "5 attempts / 15 min lockout per IP & account" },
    { label: "No-Index & No-Store Portal Headers", active: true, detail: "X-Robots-Tag & Cache-Control: no-store" },
    { label: "Magic-Byte Upload Verification", active: true, detail: "Blocks MIME spoofing & SVG XSS uploads" },
    { label: "Strict CSP, HSTS, XFO & COOP", active: true, detail: "Enforced across all public & portal routes" },
  ];

  return (
    <div className="vp-stack">
      <div className="vp-page-header">
        <div>
          <h1 className="vp-h1">Security &amp; Settings Center</h1>
          <p className="vp-subtitle">
            Monitor defense layers, integration health, audit trail, and operator credentials.
          </p>
        </div>
        <span className="vp-badge vp-badge-green">
          <ShieldCheck size={13} /> Hardened Mode Active
        </span>
      </div>

      {/* Integration Health */}
      <div className="vp-grid-4">
        <div className="vp-card">
          <div className="vp-stat-label">Database Backend</div>
          <div style={{ marginTop: 8 }}>
            <span className={`vp-badge ${integrations.database ? "vp-badge-green" : "vp-badge-amber"}`}>
              {integrations.database ? "Connected" : "Partial / Unconfigured"}
            </span>
          </div>
          <p className="vp-help" style={{ marginTop: 8 }}>
            Inquiries &amp; catalog storage
          </p>
        </div>

        <div className="vp-card">
          <div className="vp-stat-label">Email Dispatch</div>
          <div style={{ marginTop: 8 }}>
            <span className={`vp-badge ${integrations.email ? "vp-badge-green" : "vp-badge-amber"}`}>
              {integrations.email ? "Resend Active" : "Not Configured"}
            </span>
          </div>
          <p className="vp-help" style={{ marginTop: 8 }}>
            RFQ notification delivery
          </p>
        </div>

        <div className="vp-card">
          <div className="vp-stat-label">reCAPTCHA v3</div>
          <div style={{ marginTop: 8 }}>
            <span className={`vp-badge ${integrations.captcha ? "vp-badge-green" : "vp-badge-red"}`}>
              {integrations.captcha ? "Protected" : "Keys Missing"}
            </span>
          </div>
          <p className="vp-help" style={{ marginTop: 8 }}>
            Automated spam &amp; bot defense
          </p>
        </div>

        <div className="vp-card">
          <div className="vp-stat-label">Media Storage</div>
          <div style={{ marginTop: 8 }}>
            <span className={`vp-badge ${integrations.blobStorage ? "vp-badge-green" : "vp-badge-amber"}`}>
              {integrations.blobStorage ? "Supabase Storage Active" : "Not Configured"}
            </span>
          </div>
          <p className="vp-help" style={{ marginTop: 8 }}>
            Supabase public media bucket
          </p>
        </div>
      </div>

      {/* Security Controls & Passphrase Rotation */}
      <div className="vp-grid-2">
        <div className="vp-card vp-stack" style={{ gap: 14 }}>
          <h2 className="vp-h2">Active Security Controls</h2>
          <div className="vp-stack" style={{ gap: 10 }}>
            {securityControls.map((ctrl) => (
              <div
                key={ctrl.label}
                className="vp-sub-box vp-flex-between"
                style={{ padding: "10px 12px" }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{ctrl.label}</div>
                  <div className="vp-help">{ctrl.detail}</div>
                </div>
                {ctrl.active ? (
                  <CheckCircle2 size={18} style={{ color: "#16a34a", flexShrink: 0 }} />
                ) : (
                  <AlertTriangle size={18} style={{ color: "#d97706", flexShrink: 0 }} />
                )}
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="vp-card vp-stack" style={{ gap: 14 }}>
          <div className="vp-flex" style={{ gap: 8 }}>
            <Lock size={17} style={{ color: "#1a365d" }} />
            <h2 className="vp-h2">Rotate Operator Passphrase</h2>
          </div>
          <p className="vp-help">
            Signed in as <strong>{email}</strong>. Passphrases require 12+ characters with uppercase, lowercase, number, and symbol.
          </p>

          {error && <div className="vp-alert vp-alert-error">{error}</div>}
          {success && <div className="vp-alert vp-alert-success">{success}</div>}
          {generatedHash && (
            <div className="vp-sub-box">
              <div className="vp-label" style={{ marginBottom: 4 }}>
                Generated Bcrypt Hash (set as ADMIN_PASSWORD_HASH):
              </div>
              <code className="vp-mono" style={{ fontSize: 11, wordBreak: "break-all" }}>
                {generatedHash}
              </code>
            </div>
          )}

          <div className="vp-field">
            <label className="vp-label">Current Passphrase</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="vp-input"
            />
          </div>

          <div className="vp-field">
            <label className="vp-label">New Passphrase</label>
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="vp-input"
            />
          </div>

          <div className="vp-field">
            <label className="vp-label">Confirm New Passphrase</label>
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="vp-input"
            />
          </div>

          <div>
            <button type="submit" disabled={saving} className="vp-btn vp-btn-primary">
              {saving ? "Updating..." : "Update Passphrase"}
            </button>
          </div>
        </form>
      </div>

      {/* Audit Log */}
      <div className="vp-table-card">
        <div
          className="vp-flex-between"
          style={{ padding: "14px 16px", borderBottom: "1px solid var(--neutral-200)" }}
        >
          <div>
            <h2 className="vp-h2">Security &amp; Activity Audit Log</h2>
            <p className="vp-help">Authentication attempts, lockouts, and catalog mutations</p>
          </div>
          <span className="vp-badge vp-badge-neutral">{auditEvents.length} Events</span>
        </div>

        {auditEvents.length === 0 ? (
          <div className="vp-empty">No audit events recorded yet in this runtime session.</div>
        ) : (
          <div className="vp-table-wrap">
            <table className="vp-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Event</th>
                  <th>Actor</th>
                  <th>IP</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {auditEvents.map((ev) => (
                  <tr key={ev.id}>
                    <td className="vp-mono" style={{ fontSize: 11, whiteSpace: "nowrap" }}>
                      {new Date(ev.timestamp).toLocaleString("en-IN")}
                    </td>
                    <td className="vp-mono" style={{ fontSize: 12, fontWeight: 600 }}>
                      {ev.action}
                    </td>
                    <td style={{ fontSize: 12 }}>{ev.actor}</td>
                    <td className="vp-mono" style={{ fontSize: 12 }}>
                      {ev.ip}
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
                    <td className="vp-help">{ev.details || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
