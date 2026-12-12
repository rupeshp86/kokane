import React, { useState } from "react";
import { AlertCircle, Copy, UserPlus, X } from "lucide-react";
import { createPracticeApi, type ApiTeamInviteResponse, type ApiTeamMember } from "../../lib/api";

export function InviteTeamModal({
  onClose,
  onSuccess,
  api
}: {
  onClose: () => void;
  onSuccess: (member: ApiTeamMember) => void;
  api: ReturnType<typeof createPracticeApi>;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("associate");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteResult, setInviteResult] = useState<ApiTeamInviteResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const nameInvalid = attemptedSubmit && !fullName.trim();
  const emailInvalid = attemptedSubmit && (!email.trim() || !email.includes("@"));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    if (!fullName.trim() || !email.trim() || !email.includes("@")) return;

    try {
      setLoading(true);
      setError(null);
      let res: ApiTeamInviteResponse;
      try {
        res = await api.inviteTeamMember({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          role
        });
      } catch (firstErr: any) {
        if (firstErr.message && (firstErr.message.includes("token") || firstErr.message.includes("401"))) {
          // Attempt session renewal and retry once
          await api.refreshSession();
          res = await api.inviteTeamMember({
            full_name: fullName.trim(),
            email: email.trim().toLowerCase(),
            role
          });
        } else {
          throw firstErr;
        }
      }
      setInviteResult(res);
      onSuccess(res.member);
    } catch (err: any) {
      if (err.message && (err.message.includes("already has an account") || err.message.includes("409"))) {
        setError(`An account for "${email.trim().toLowerCase()}" already exists in Kokane Associates. You can manage or reactivate their access from the Team Roster.`);
      } else {
        setError(err.message || "Failed to issue invitation");
      }
    } finally {
      setLoading(false);
    }
  };

  const copyToken = () => {
    if (!inviteResult) return;
    navigator.clipboard.writeText(inviteResult.token);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="modal-layer">
      <div className="drawer-scrim" onClick={onClose} />
      <div className="task-modal" style={{ background: "white", padding: 24, borderRadius: 10, width: "min(480px, 94%)", zIndex: 100, position: "relative" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: 6, background: "var(--app-teal-soft)", display: "grid", placeItems: "center", color: "var(--app-teal)" }}>
              <UserPlus size={16} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, color: "var(--app-ink)" }}>Onboard New Team Member</h2>
              <div style={{ fontSize: 11, color: "var(--app-muted)", marginTop: 1 }}>Grant chamber workspace access to advocates or clerks</div>
            </div>
          </div>
          <button className="icon-button" onClick={onClose}><X size={16} /></button>
        </div>

        {!inviteResult ? (
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
            {error && (
              <div style={{ background: "#fee2e2", border: "1px solid #fecaca", padding: "8px 12px", borderRadius: 6, fontSize: 12, color: "#991b1b" }}>
                {error}
              </div>
            )}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>
                  Full Name <span style={{ color: "#ef4444" }}>*</span>
                </span>
                {nameInvalid && (
                  <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                    <AlertCircle size={11} /> Compulsory
                  </span>
                )}
              </div>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Adv. Rohit Mane"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 7,
                  border: nameInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                  background: nameInvalid ? "#fff5f5" : "white",
                  fontSize: 12,
                  boxSizing: "border-box",
                  transition: "all 0.15s ease"
                }}
              />
              {nameInvalid && (
                <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                  <AlertCircle size={12} /> Compulsory: Full name cannot be empty
                </span>
              )}
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>
                  Email Address <span style={{ color: "#ef4444" }}>*</span>
                </span>
                {emailInvalid && (
                  <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                    <AlertCircle size={11} /> Compulsory
                  </span>
                )}
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="r.mane@example.com"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 7,
                  border: emailInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                  background: emailInvalid ? "#fff5f5" : "white",
                  fontSize: 12,
                  boxSizing: "border-box",
                  transition: "all 0.15s ease"
                }}
              />
              {emailInvalid && (
                <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                  <AlertCircle size={12} /> Compulsory: Please enter a valid email address
                </span>
              )}
            </div>

            <label>
              <span style={{ display: "block", fontSize: 11, fontWeight: 700, marginBottom: 4 }}>Chamber Role <span style={{ color: "#ef4444" }}>*</span></span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                style={{ width: "100%", padding: "8px 10px", borderRadius: 7, border: "1px solid var(--app-border)", background: "white", fontSize: 12, boxSizing: "border-box" }}
              >
                <option value="associate">Senior / Junior Associate (Case Management)</option>
                <option value="paralegal">Court / Revenue Clerk (Filing & Tracking)</option>
                <option value="accounts">Office / Accounts Staff (Billing & Invoices)</option>
              </select>
              <small style={{ color: "var(--app-muted)", fontSize: 10, marginTop: 4, display: "block" }}>
                * Managing Advocate (Admin) is configured exclusively in backend settings.
              </small>
            </label>

            {(nameInvalid || emailInvalid) && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 6, color: "#b91c1c", fontSize: 11 }}>
                <AlertCircle size={14} style={{ flexShrink: 0 }} />
                <span>Please complete all compulsory fields highlighted above.</span>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6, paddingTop: 12, borderTop: "1px solid var(--app-border)" }}>
              <button type="button" className="secondary-button" onClick={onClose} disabled={loading}>Cancel</button>
              <button type="submit" className="primary-button" disabled={loading}>
                {loading ? "Generating invite..." : "Issue Invitation"}
              </button>
            </div>
          </form>
        ) : (
          <div style={{ display: "grid", gap: 14 }}>
            <div style={{ background: "#f0fdf9", border: "1px solid #cceee8", padding: 14, borderRadius: 8, color: "var(--app-teal)" }}>
              <strong>Invitation Token Generated!</strong>
              <p style={{ margin: "4px 0 0", fontSize: 11 }}>
                Share this secure onboarding token with {inviteResult.member.full_name} to complete account activation.
              </p>
            </div>
            <div style={{ background: "var(--app-canvas)", padding: 10, borderRadius: 6, fontFamily: "monospace", fontSize: 11, wordBreak: "break-all", border: "1px solid var(--app-border)" }}>
              {inviteResult.token}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="secondary-button" onClick={copyToken}>
                {copied ? "Copied!" : "Copy Token"}
              </button>
              <button type="button" className="primary-button" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
