import React, { useMemo, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import type { ApiMatter } from "../../lib/api";
import { LockedContextBadge, SearchableSelect, type SearchableOption } from "../common";

export function ProceedingModal({
  matters,
  defaultMatterId,
  onClose,
  onSave
}: {
  matters: ApiMatter[];
  defaultMatterId?: string;
  onClose: () => void;
  onSave: (draft: { matter_id: string; title: string; forum: string; reference?: string; location?: string; status: string; next_date?: string }) => void | Promise<any>;
}) {
  const [matterId, setMatterId] = useState(defaultMatterId || matters[0]?.id || "");
  const [title, setTitle] = useState("");
  const [forum, setForum] = useState("Pune District & Sessions Court");
  const [reference, setReference] = useState("");
  const [location, setLocation] = useState("Court Hall 2");
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const lockedMatter = defaultMatterId ? matters.find((m) => m.id === defaultMatterId) : null;

  const matterOptions = useMemo<SearchableOption[]>(
    () =>
      matters.map((m) => ({
        value: m.id,
        label: m.title,
        sublabel: m.case_number || m.court_forum || undefined,
        badge: m.practice_area,
        badgeTone: "teal" as const
      })),
    [matters]
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    if (!title.trim() || !matterId) return;
    onSave({ matter_id: matterId, title: title.trim(), forum, reference, location, status: "Active" });
  };

  const titleInvalid = attemptedSubmit && !title.trim();
  const matterInvalid = attemptedSubmit && !matterId;

  return (
    <div className="modal-layer">
      <div className="drawer-scrim" onClick={onClose} />
      <div className="task-modal" style={{ background: "white", padding: "20px 24px", borderRadius: 12, width: "min(480px, 94%)", zIndex: 100, position: "relative", boxShadow: "0 20px 50px rgba(16, 34, 55, 0.2)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, paddingBottom: 12, borderBottom: "1px solid var(--app-border)" }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--app-ink)" }}>Add Proceeding File</h2>
          <button className="icon-button" onClick={onClose} title="Close"><X size={16} /></button>
        </div>
        <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <span style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>
                Linked Matter <span style={{ color: "#ef4444" }}>*</span>
              </span>
              {matterInvalid && (
                <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                  <AlertCircle size={11} /> Compulsory
                </span>
              )}
            </div>
            {lockedMatter ? (
              <LockedContextBadge
                label={lockedMatter.title}
                sublabel={lockedMatter.court_forum || lockedMatter.practice_area || undefined}
                tag="Locked to this matter"
              />
            ) : (
              <div style={{ border: matterInvalid ? "1.5px solid #ef4444" : undefined, borderRadius: 8, background: matterInvalid ? "#fff5f5" : undefined }}>
                <SearchableSelect
                  options={matterOptions}
                  value={matterId}
                  onChange={setMatterId}
                  placeholder="Select linked matter..."
                  searchPlaceholder="Search matters by title, forum, case no..."
                  itemName="matters"
                />
              </div>
            )}
            {matterInvalid && (
              <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                <AlertCircle size={12} /> Compulsory: Please select a linked matter
              </span>
            )}
          </div>

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>
                Proceeding Title <span style={{ color: "#ef4444" }}>*</span>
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
              placeholder="e.g. Regular bail application"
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
                <AlertCircle size={12} /> Compulsory: Proceeding title cannot be empty
              </span>
            )}
          </div>

          <div className="modal-two-col-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <label>
              <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--app-ink)", marginBottom: 5 }}>Forum / Authority</span>
              <input
                value={forum}
                onChange={(e) => setForum(e.target.value)}
                style={{ width: "100%", padding: "8px 10px", borderRadius: 7, border: "1px solid var(--app-border)", background: "white", fontSize: 12 }}
              />
            </label>
            <label>
              <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--app-ink)", marginBottom: 5 }}>Case / Reference No.</span>
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. BA/2026/041"
                style={{ width: "100%", padding: "8px 10px", borderRadius: 7, border: "1px solid var(--app-border)", background: "white", fontSize: 12 }}
              />
            </label>
          </div>

          {(titleInvalid || matterInvalid) && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 6, color: "#b91c1c", fontSize: 11 }}>
              <AlertCircle size={14} style={{ flexShrink: 0 }} />
              <span>Please complete all compulsory fields highlighted above.</span>
            </div>
          )}

          <div className="modal-action-footer" style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10, paddingTop: 14, borderTop: "1px solid var(--app-border)" }}>
            <button type="button" className="secondary-button" onClick={onClose} style={{ height: 38, padding: "0 16px", borderRadius: 8, fontSize: 13, fontWeight: 600 }}>Cancel</button>
            <button type="submit" className="primary-button" style={{ height: 38, padding: "0 20px", borderRadius: 8, fontSize: 13, fontWeight: 600 }}>Add proceeding</button>
          </div>
        </form>
      </div>
    </div>
  );
}
