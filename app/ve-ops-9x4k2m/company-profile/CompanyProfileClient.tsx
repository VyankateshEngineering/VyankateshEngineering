"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { upsertCompanyProfile } from "./actions";

type InitialData = {
  id: string;
  name: string;
  description: string;
  foundedYear: number | null;
  address: {
    street?: string;
    locality?: string;
    region?: string;
    postalCode?: string;
    country?: string;
  } | null;
  geo: { lat?: number; lng?: number; latitude?: number; longitude?: number } | null;
  contact: { email?: string; phone?: string; mapEmbedUrl?: string } | null;
  capabilities: string[];
  processes: { title: string; desc?: string; description?: string }[] | null;
  industries: string[];
};

export default function CompanyProfileClient({
  initialData,
  isNew,
  dbError,
}: {
  initialData: InitialData;
  isNew: boolean;
  dbError?: string | null;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [name, setName] = useState(initialData.name);
  const [description, setDescription] = useState(initialData.description);
  const [foundedYear, setFoundedYear] = useState(initialData.foundedYear?.toString() ?? "");

  const [street, setStreet] = useState(initialData.address?.street ?? "");
  const [locality, setLocality] = useState(initialData.address?.locality ?? "");
  const [region, setRegion] = useState(initialData.address?.region ?? "");
  const [postalCode, setPostalCode] = useState(initialData.address?.postalCode ?? "");
  const [country, setCountry] = useState(initialData.address?.country ?? "IN");

  const [lat, setLat] = useState(
    String(initialData.geo?.lat ?? initialData.geo?.latitude ?? "19.837878")
  );
  const [lng, setLng] = useState(
    String(initialData.geo?.lng ?? initialData.geo?.longitude ?? "75.246699")
  );

  const [email, setEmail] = useState(initialData.contact?.email ?? "");
  const [phone, setPhone] = useState(initialData.contact?.phone ?? "");
  const [mapEmbedUrl, setMapEmbedUrl] = useState(initialData.contact?.mapEmbedUrl ?? "");

  const [capabilities, setCapabilities] = useState<string[]>(initialData.capabilities);
  const [capInput, setCapInput] = useState("");

  const [industries, setIndustries] = useState<string[]>(initialData.industries);
  const [indInput, setIndInput] = useState("");

  const [processes, setProcesses] = useState<{ title: string; desc: string }[]>(() => {
    if (initialData.processes && initialData.processes.length > 0) {
      return initialData.processes.map((p) => ({
        title: p.title ?? "",
        desc: p.desc ?? p.description ?? "",
      }));
    }
    return [{ title: "", desc: "" }];
  });

  const addCap = () => {
    const t = capInput.trim();
    if (!t) return;
    setCapabilities((v) => [...v, t]);
    setCapInput("");
  };

  const addInd = () => {
    const t = indInput.trim();
    if (!t) return;
    setIndustries((v) => [...v, t]);
    setIndInput("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const parsedLat = lat.trim() ? Number(lat) : undefined;
      const parsedLng = lng.trim() ? Number(lng) : undefined;

      await upsertCompanyProfile({
        name: name.trim(),
        description: description.trim(),
        foundedYear: foundedYear.trim() ? parseInt(foundedYear, 10) : null,
        address: {
          street: street.trim(),
          locality: locality.trim(),
          region: region.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
        },
        geo:
          parsedLat !== undefined && parsedLng !== undefined
            ? { lat: parsedLat, lng: parsedLng }
            : null,
        contact: {
          email: email.trim(),
          phone: phone.trim(),
          mapEmbedUrl: mapEmbedUrl.trim(),
        },
        capabilities,
        processes: processes
          .filter((p) => p.title.trim())
          .map((p) => ({ title: p.title.trim(), desc: p.desc.trim() })),
        industries,
      });

      setSuccess("Company profile saved and published.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save company profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="vp-stack">
      <div className="vp-page-header">
        <div>
          <h1 className="vp-h1">Company Profile</h1>
          <p className="vp-subtitle">
            Manage official company details, plant address, contact channels, and manufacturing capabilities.
          </p>
        </div>
        {isNew && <span className="vp-badge vp-badge-amber">Will create initial profile on save</span>}
      </div>

      {dbError && (
        <div className="vp-alert vp-alert-warn">
          <strong>Database Notice:</strong> {dbError}
        </div>
      )}
      {error && <div className="vp-alert vp-alert-error">{error}</div>}
      {success && <div className="vp-alert vp-alert-success">{success}</div>}

      <div className="vp-card vp-stack">
        <h2 className="vp-h2">General Information</h2>
        <div className="vp-grid-2">
          <div className="vp-field">
            <label className="vp-label">Company Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="vp-input"
            />
          </div>
          <div className="vp-field">
            <label className="vp-label">Founded Year</label>
            <input
              type="number"
              min={1800}
              max={2100}
              value={foundedYear}
              onChange={(e) => setFoundedYear(e.target.value)}
              className="vp-input"
            />
          </div>
        </div>
        <div className="vp-field">
          <label className="vp-label">Description *</label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="vp-textarea"
          />
        </div>
      </div>

      <div className="vp-card vp-stack">
        <h2 className="vp-h2">Plant Address &amp; Coordinates</h2>
        <div className="vp-grid-2">
          <div className="vp-field">
            <label className="vp-label">Street / MIDC Plot</label>
            <input value={street} onChange={(e) => setStreet(e.target.value)} className="vp-input" />
          </div>
          <div className="vp-field">
            <label className="vp-label">City / Locality</label>
            <input value={locality} onChange={(e) => setLocality(e.target.value)} className="vp-input" />
          </div>
          <div className="vp-field">
            <label className="vp-label">State / Region</label>
            <input value={region} onChange={(e) => setRegion(e.target.value)} className="vp-input" />
          </div>
          <div className="vp-field">
            <label className="vp-label">Postal Code</label>
            <input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="vp-input" />
          </div>
          <div className="vp-field">
            <label className="vp-label">Country</label>
            <input value={country} onChange={(e) => setCountry(e.target.value)} className="vp-input" />
          </div>
          <div className="vp-grid-2">
            <div className="vp-field">
              <label className="vp-label">Latitude</label>
              <input value={lat} onChange={(e) => setLat(e.target.value)} className="vp-input vp-mono" />
            </div>
            <div className="vp-field">
              <label className="vp-label">Longitude</label>
              <input value={lng} onChange={(e) => setLng(e.target.value)} className="vp-input vp-mono" />
            </div>
          </div>
        </div>
      </div>

      <div className="vp-card vp-stack">
        <h2 className="vp-h2">Contact &amp; Map</h2>
        <div className="vp-grid-2">
          <div className="vp-field">
            <label className="vp-label">Primary Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="vp-input" />
          </div>
          <div className="vp-field">
            <label className="vp-label">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="vp-input" />
          </div>
        </div>
        <div className="vp-field">
          <label className="vp-label">Google Maps Embed URL (HTTPS Google Maps only)</label>
          <input
            value={mapEmbedUrl}
            onChange={(e) => setMapEmbedUrl(e.target.value)}
            placeholder="https://maps.google.com/maps?q=..."
            className="vp-input vp-mono"
          />
        </div>
      </div>

      <div className="vp-card vp-stack">
        <h2 className="vp-h2">Capabilities &amp; Industries</h2>
        <div className="vp-field">
          <label className="vp-label">Capabilities</label>
          <div className="vp-flex" style={{ gap: 8 }}>
            <input
              value={capInput}
              onChange={(e) => setCapInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCap();
                }
              }}
              placeholder="Add capability (e.g. VMC Machining)"
              className="vp-input"
            />
            <button type="button" onClick={addCap} className="vp-btn vp-btn-secondary">
              Add
            </button>
          </div>
          <div className="vp-tags">
            {capabilities.map((c, idx) => (
              <span key={idx} className="vp-tag">
                {c}
                <button
                  type="button"
                  onClick={() => setCapabilities((v) => v.filter((_, i) => i !== idx))}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="vp-field">
          <label className="vp-label">Industries Served</label>
          <div className="vp-flex" style={{ gap: 8 }}>
            <input
              value={indInput}
              onChange={(e) => setIndInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addInd();
                }
              }}
              placeholder="Add industry (e.g. Automotive)"
              className="vp-input"
            />
            <button type="button" onClick={addInd} className="vp-btn vp-btn-secondary">
              Add
            </button>
          </div>
          <div className="vp-tags">
            {industries.map((ind, idx) => (
              <span key={idx} className="vp-tag">
                {ind}
                <button
                  type="button"
                  onClick={() => setIndustries((v) => v.filter((_, i) => i !== idx))}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="vp-stack" style={{ gap: 10 }}>
          <div className="vp-flex-between">
            <span className="vp-label">Manufacturing Processes</span>
            <button
              type="button"
              onClick={() => setProcesses((p) => [...p, { title: "", desc: "" }])}
              className="vp-btn vp-btn-secondary vp-btn-sm"
            >
              + Add Process
            </button>
          </div>
          {processes.map((proc, idx) => (
            <div key={idx} className="vp-sub-box vp-grid-2">
              <input
                value={proc.title}
                onChange={(e) =>
                  setProcesses((p) =>
                    p.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it))
                  )
                }
                placeholder="Process Title (e.g. Vacuum Hardening)"
                className="vp-input"
              />
              <div className="vp-flex" style={{ gap: 8 }}>
                <input
                  value={proc.desc}
                  onChange={(e) =>
                    setProcesses((p) =>
                      p.map((it, i) => (i === idx ? { ...it, desc: e.target.value } : it))
                    )
                  }
                  placeholder="Process details"
                  className="vp-input"
                />
                <button
                  type="button"
                  onClick={() => setProcesses((p) => p.filter((_, i) => i !== idx))}
                  className="vp-btn vp-btn-danger-outline vp-btn-sm"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <button type="submit" disabled={saving} className="vp-btn vp-btn-primary">
          {saving ? "Saving..." : isNew ? "Create Company Profile" : "Save Company Profile"}
        </button>
      </div>
    </form>
  );
}
