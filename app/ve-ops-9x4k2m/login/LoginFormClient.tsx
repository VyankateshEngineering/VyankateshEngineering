"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail, ArrowRight } from "lucide-react";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="vp-btn vp-btn-primary"
      style={{ width: "100%", minHeight: 44, fontSize: "0.9rem" }}
    >
      {pending ? (
        <>
          <Loader2 size={16} className="animate-spin" />
          <span>Verifying credentials...</span>
        </>
      ) : (
        <>
          <span>Sign In to Console</span>
          <ArrowRight size={16} />
        </>
      )}
    </button>
  );
}

export default function LoginFormClient({
  action,
  callbackUrl,
  hasError,
}: {
  action: (formData: FormData) => Promise<void>;
  callbackUrl: string;
  hasError: boolean;
}) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <>
      {hasError && (
        <div role="alert" className="vp-alert vp-alert-error" style={{ marginBottom: 18 }}>
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            Authentication failed or access is temporarily locked. Verify your credentials and try again.
          </span>
        </div>
      )}

      <form action={action} className="vp-stack" style={{ gap: 16 }}>
        <input type="hidden" name="callbackUrl" value={callbackUrl} />

        {/* Invisible honeypot trap */}
        <div
          style={{
            position: "absolute",
            left: "-9999px",
            width: 1,
            height: 1,
            overflow: "hidden",
          }}
          aria-hidden="true"
        >
          <label htmlFor="company_code">Company Code</label>
          <input
            id="company_code"
            name="company_code"
            type="text"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        <div className="vp-field">
          <label htmlFor="email" className="vp-label">
            Operator Email
          </label>
          <div className="vp-input-wrap">
            <Mail size={16} className="vp-input-icon" aria-hidden="true" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="operator@company.com"
              className="vp-input vp-input-has-icon"
            />
          </div>
        </div>

        <div className="vp-field">
          <label htmlFor="password" className="vp-label">
            Passphrase
          </label>
          <div className="vp-input-wrap">
            <Lock size={16} className="vp-input-icon" aria-hidden="true" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              placeholder="Enter passphrase"
              className="vp-input vp-input-has-icon vp-input-has-right"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="vp-eye-btn"
              aria-label={showPassword ? "Hide passphrase" : "Show passphrase"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <SubmitButton />
      </form>
    </>
  );
}
