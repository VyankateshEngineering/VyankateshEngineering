/**
 * Structured security & admin audit logger.
 * Keeps a bounded in-memory ring buffer for the Security Center UI,
 * logs structured JSON lines to stdout/stderr for log aggregators,
 * and optionally persists to Supabase `security_audit_logs` if available.
 */

export type AuditSeverity = "info" | "warn" | "critical";

export interface AuditEvent {
  id: string;
  timestamp: string;
  action: string;
  actor: string;
  ip: string;
  userAgent: string;
  target?: string;
  status: "success" | "failure" | "blocked";
  severity: AuditSeverity;
  details?: string;
}

const MAX_EVENTS = 200;

const globalAudit = globalThis as unknown as {
  __veAuditEvents?: AuditEvent[];
};

const eventBuffer: AuditEvent[] = globalAudit.__veAuditEvents ?? [];
if (!globalAudit.__veAuditEvents) {
  globalAudit.__veAuditEvents = eventBuffer;
}

export async function recordAuditEvent(
  input: Omit<AuditEvent, "id" | "timestamp">
): Promise<void> {
  const event: AuditEvent = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    ...input,
    userAgent: (input.userAgent || "unknown").slice(0, 180),
    details: input.details ? input.details.slice(0, 300) : undefined,
  };

  eventBuffer.unshift(event);
  if (eventBuffer.length > MAX_EVENTS) {
    eventBuffer.length = MAX_EVENTS;
  }

  // Structured server log for Vercel/SIEM ingestion
  const logLine = JSON.stringify({
    type: "SECURITY_AUDIT",
    ...event,
  });
  if (event.severity === "critical" || event.status === "blocked") {
    console.warn(logLine);
  } else {
    console.info(logLine);
  }

  // Optional best-effort persistence to Supabase if table exists
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supabaseUrl && serviceKey) {
    try {
      await fetch(`${supabaseUrl}/rest/v1/security_audit_logs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          action: event.action,
          actor: event.actor,
          ip: event.ip,
          user_agent: event.userAgent,
          target: event.target ?? null,
          status: event.status,
          severity: event.severity,
          details: event.details ?? null,
        }),
      });
    } catch {
      // Table is optional; never block operations if audit table isn't migrated
    }
  }
}

export async function getRecentAuditEvents(limit = 50): Promise<AuditEvent[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceKey) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/security_audit_logs?order=created_at.desc&limit=${Math.min(100, limit)}`,
        {
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
          },
          cache: "no-store",
        }
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0) {
          return rows.map((r: Record<string, unknown>) => ({
            id: String(r.id ?? ""),
            timestamp: String(r.created_at ?? new Date().toISOString()),
            action: String(r.action ?? ""),
            actor: String(r.actor ?? "unknown"),
            ip: String(r.ip ?? "unknown"),
            userAgent: String(r.user_agent ?? "unknown"),
            target: r.target ? String(r.target) : undefined,
            status: (r.status as AuditEvent["status"]) ?? "success",
            severity: (r.severity as AuditSeverity) ?? "info",
            details: r.details ? String(r.details) : undefined,
          }));
        }
      }
    } catch {
      // Fall back to in-memory ring buffer
    }
  }

  return eventBuffer.slice(0, limit);
}
