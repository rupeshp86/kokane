import React, { useMemo, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import type { ApiClient, ApiMatter } from "../../lib/api";
import { LockedContextBadge, SearchableSelect, type SearchableOption } from "../common";
import { MATTER_STATUS_OPTIONS } from "../../constants/practiceAreas";

export function MatterModal({
  initial,
  clients,
  defaultClientId,
  onClose,
  onSave
}: {
  initial: ApiMatter | null;
  clients: ApiClient[];
  defaultClientId?: string;
  onClose: () => void;
  onSave: (initial: ApiMatter | null, draft: Partial<ApiMatter>) => void | Promise<any>;
}) {
  const [title, setTitle] = useState(initial?.title || "");
  const [clientId, setClientId] = useState(initial?.client_id || defaultClientId || clients[0]?.id || "");
  const [practiceArea, setPracticeArea] = useState(initial?.practice_area || "Civil litigation");
  const [priority, setPriority] = useState(initial?.priority || "normal");
  const [status, setStatus] = useState(initial?.status || "active");
  const [nextAction, setNextAction] = useState(initial?.next_action || "");
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const lockedClient = defaultClientId ? clients.find((c) => c.id === defaultClientId) : null;

  const clientOptions = useMemo<SearchableOption[]>(
    () =>
      clients.map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: c.phone || c.email || undefined,
        badge: c.client_type || undefined,
        badgeTone: "slate" as const
      })),
    [clients]
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    if (!title.trim() || !clientId) return;
    onSave(initial, {
      title: title.trim(),
      client_id: clientId,
      practice_area: practiceArea,
      status: status,
      priority: priority as any,
      next_action: nextAction.trim() || null
    });
  };

  const titleInvalid = attemptedSubmit && !title.trim();
  const clientInvalid = attemptedSubmit && !clientId;

  return (
    <div className="modal-layer">
      <div className="drawer-scrim" onClick={onClose} />
      <div className="task-modal" style={{ background: "white", padding: "20px 24px", borderRadius: 12, width: "min(500px, 94%)", zIndex: 100, position: "relative", boxShadow: "0 20px 50px rgba(16, 34, 55, 0.2)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, paddingBottom: 12, borderBottom: "1px solid var(--app-border)" }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--app-ink)" }}>{initial ? "Edit Matter" : "Start New Legal Matter"}</h2>
          <button className="icon-button" onClick={onClose} title="Close"><X size={16} /></button>
        </div>
        <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>
                Matter Title <span style={{ color: "#ef4444" }}>*</span>
              </span>
              {titleInvalid && (
                <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                  <AlertCircle size={11} /> Compulsory
                </span>
              )}
            </div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. State v. Rohan Deshmukh"
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 7,
                border: titleInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                background: titleInvalid ? "#fff5f5" : "white",
                fontSize: 13,
                outline: "none",
                transition: "all 0.15s ease"
              }}
            />
            {titleInvalid && (
              <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                <AlertCircle size={12} /> Compulsory: Matter title cannot be empty
              </span>
            )}
          </div>

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <span style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>
                Client <span style={{ color: "#ef4444" }}>*</span>
              </span>
              {clientInvalid && (
                <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                  <AlertCircle size={11} /> Compulsory
                </span>
              )}
            </div>
            {lockedClient ? (
              <LockedContextBadge
                label={lockedClient.name}
                sublabel={lockedClient.phone || lockedClient.email || undefined}
                tag="Pre-selected from Client"
              />
            ) : (
              <div style={{ border: clientInvalid ? "1.5px solid #ef4444" : undefined, borderRadius: 8, background: clientInvalid ? "#fff5f5" : undefined }}>
                <SearchableSelect
                  options={clientOptions}
                  value={clientId}
                  onChange={setClientId}
                  placeholder="Search and select client..."
                  searchPlaceholder="Search client by name, phone, email..."
                  itemName="clients"
                />
              </div>
            )}
            {clientInvalid && (
              <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                <AlertCircle size={12} /> Compulsory: Please select a client for this matter
              </span>
            )}
          </div>

          <div className="modal-two-col-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label>
              <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--app-ink)", marginBottom: 5 }}>Practice Area</span>
              <select
                value={practiceArea}
                onChange={(e) => setPracticeArea(e.target.value)}
                style={{ width: "100%", padding: "8px 10px", borderRadius: 7, border: "1px solid var(--app-border)", background: "white", fontSize: 12 }}
              >
                <option>Criminal / Bail</option>
                <option>Civil litigation</option>
                <option>Revenue / Land</option>
                <option>Property documentation</option>
                <option>Family / Succession</option>
                <option>Commercial / Arbitration</option>
              </select>
            </label>
            <label>
              <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--app-ink)", marginBottom: 5 }}>Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                style={{ width: "100%", padding: "8px 10px", borderRadius: 7, border: "1px solid var(--app-border)", background: "white", fontSize: 12 }}
              >
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </label>
          </div>

          <div className="modal-two-col-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label>
              <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--app-ink)", marginBottom: 5 }}>Matter Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                style={{ width: "100%", padding: "8px 10px", borderRadius: 7, border: "1px solid var(--app-border)", background: "white", fontSize: 12 }}
              >
                {MATTER_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--app-ink)", marginBottom: 5 }}>Next Planned Action</span>
              <input
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder="e.g. File counter affidavit"
                style={{ width: "100%", padding: "8px 12px", borderRadius: 7, border: "1px solid var(--app-border)", background: "white", fontSize: 12 }}
              />
            </label>
          </div>

          {(titleInvalid || clientInvalid) && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 6, color: "#b91c1c", fontSize: 11 }}>
              <AlertCircle size={14} style={{ flexShrink: 0 }} />
              <span>Please complete all compulsory fields highlighted above.</span>
            </div>
          )}

          <div className="modal-action-footer" style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10, paddingTop: 14, borderTop: "1px solid var(--app-border)" }}>
            <button type="button" className="secondary-button" onClick={onClose} style={{ height: 38, padding: "0 16px", borderRadius: 8, fontSize: 13, fontWeight: 600 }}>Cancel</button>
            <button type="submit" className="primary-button" style={{ height: 38, padding: "0 20px", borderRadius: 8, fontSize: 13, fontWeight: 600 }}>
              {initial ? "Save changes" : "Create matter"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
