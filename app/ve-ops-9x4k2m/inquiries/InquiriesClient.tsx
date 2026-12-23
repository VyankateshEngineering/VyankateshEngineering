"use client";

import { useState, useMemo } from "react";
import { Download, Search, Trash2 } from "lucide-react";
import { updateInquiryStatus, deleteInquiry } from "./actions";

export interface InquiryRow {
  id: string;
  name: string;
  email: string;
  company_name: string | null;
  requirement: string;
  message: string;
  status: string;
  created_at: string;
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

const STATUS_BADGE: Record<string, string> = {
  NEW: "vp-badge-amber",
  CONTACTED: "vp-badge-blue",
  QUOTED: "vp-badge-purple",
  CLOSED: "vp-badge-green",
};

export default function InquiriesClient({
  initialInquiries,
  dbError,
}: {
  initialInquiries: InquiryRow[];
  dbError?: string;
}) {
  const [rows, setRows] = useState<InquiryRow[]>(initialInquiries);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "ALL" && (r.status || "NEW") !== statusFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.company_name ?? "").toLowerCase().includes(q) ||
        r.requirement.toLowerCase().includes(q) ||
        r.message.toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilter]);

  const handleStatusChange = async (id: string, nextStatus: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      await updateInquiryStatus(id, nextStatus);
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)));
      setFeedback({ type: "success", text: `Updated status to ${nextStatus}.` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update status.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Permanently delete this customer inquiry?")) return;
    setBusyId(id);
    setFeedback(null);
    try {
      await deleteInquiry(id);
      setRows((prev) => prev.filter((r) => r.id !== id));
      setFeedback({ type: "success", text: "Inquiry deleted." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete inquiry.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = ["Date", "Name", "Email", "Company", "Requirement", "Status", "Message"];
    const csvLines = [
      headers.map(escapeCsvCell).join(","),
      ...filtered.map((r) =>
        [
          new Date(r.created_at).toISOString(),
          r.name,
          r.email,
          r.company_name ?? "",
          r.requirement,
          r.status || "NEW",
          r.message,
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const counts = useMemo(() => {
    const c = { ALL: rows.length, NEW: 0, CONTACTED: 0, QUOTED: 0, CLOSED: 0 };
    for (const r of rows) {
      const s = (r.status || "NEW") as keyof typeof c;
      if (s in c) c[s] += 1;
    }
    return c;
  }, [rows]);

  return (
    <div className="vp-stack">
      <div className="vp-page-header">
        <div>
          <h1 className="vp-h1">Customer Inquiries</h1>
          <p className="vp-subtitle">
            Manage incoming quote requests and RFQ submissions from the website contact form.
          </p>
        </div>
        <div className="vp-flex-wrap">
          <span className="vp-badge vp-badge-green">{rows.length} Total</span>
          <span className="vp-badge vp-badge-amber">{counts.NEW} New</span>
          {filtered.length > 0 && (
            <button type="button" onClick={handleExportCsv} className="vp-btn vp-btn-secondary">
              <Download size={15} /> Export CSV
            </button>
          )}
        </div>
      </div>

      {dbError && (
        <div className="vp-alert vp-alert-warn">
          <strong>Database Notice:</strong> {dbError}
        </div>
      )}

      {feedback && (
        <div className={`vp-alert ${feedback.type === "error" ? "vp-alert-error" : "vp-alert-success"}`}>
          {feedback.text}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="vp-card">
        <div className="vp-grid-3">
          <div className="vp-field">
            <label htmlFor="inq-search" className="vp-label">
              Search Inquiries
            </label>
            <div style={{ position: "relative" }}>
              <input
                id="inq-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, company, requirement..."
                className="vp-input"
              />
            </div>
          </div>

          <div className="vp-field">
            <label htmlFor="inq-status" className="vp-label">
              Filter by Status
            </label>
            <select
              id="inq-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="vp-select"
            >
              <option value="ALL">All ({counts.ALL})</option>
              <option value="NEW">New ({counts.NEW})</option>
              <option value="CONTACTED">Contacted ({counts.CONTACTED})</option>
              <option value="QUOTED">Quoted ({counts.QUOTED})</option>
              <option value="CLOSED">Closed ({counts.CLOSED})</option>
            </select>
          </div>

          <div className="vp-field" style={{ justifyContent: "flex-end" }}>
            <div className="vp-help" style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 38 }}>
              <Search size={14} /> Showing {filtered.length} of {rows.length} inquiries
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="vp-table-card">
        {filtered.length === 0 ? (
          <div className="vp-empty">No matching inquiries found.</div>
        ) : (
          <div className="vp-table-wrap">
            <table className="vp-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Requirement</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inq) => {
                  const dateFormatted = new Date(inq.created_at).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  const status = inq.status || "NEW";
                  return (
                    <tr key={inq.id}>
                      <td className="vp-mono" style={{ fontSize: 12, whiteSpace: "nowrap", color: "var(--neutral-500)" }}>
                        {dateFormatted}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{inq.name}</div>
                        <a
                          href={`mailto:${inq.email.replace(/[^a-zA-Z0-9._%+\-@]/g, "")}`}
                          style={{ fontSize: 12, color: "#1d4ed8", textDecoration: "none" }}
                        >
                          {inq.email}
                        </a>
                        {inq.company_name && (
                          <div className="vp-help">{inq.company_name}</div>
                        )}
                      </td>
                      <td>
                        <span className="vp-badge vp-badge-blue">{inq.requirement}</span>
                      </td>
                      <td style={{ maxWidth: 360 }}>
                        <div style={{ fontSize: 13, whiteSpace: "pre-wrap", lineHeight: 1.45 }}>
                          {inq.message}
                        </div>
                      </td>
                      <td>
                        <div className="vp-flex" style={{ gap: 8 }}>
                          <span className={`vp-badge ${STATUS_BADGE[status] ?? "vp-badge-neutral"}`}>
                            {status}
                          </span>
                          <select
                            aria-label={`Status for ${inq.name}`}
                            value={status}
                            disabled={busyId === inq.id}
                            onChange={(e) => handleStatusChange(inq.id, e.target.value)}
                            className="vp-select"
                            style={{ width: "auto", padding: "4px 8px", fontSize: 12 }}
                          >
                            <option value="NEW">NEW</option>
                            <option value="CONTACTED">CONTACTED</option>
                            <option value="QUOTED">QUOTED</option>
                            <option value="CLOSED">CLOSED</option>
                          </select>
                        </div>
                      </td>
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <button
                          type="button"
                          disabled={busyId === inq.id}
                          onClick={() => handleDelete(inq.id)}
                          className="vp-btn vp-btn-danger-outline vp-btn-sm"
                          title="Delete inquiry"
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
