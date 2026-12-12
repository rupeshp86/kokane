import React, { useMemo, useState } from "react";
import { AlertCircle, AlertTriangle, Copy, Edit2, Link2, Trash2, Type, X } from "lucide-react";
import type { ApiDocument, ApiMatter } from "../../lib/api";
import { LockedContextBadge, SearchableSelect, type SearchableOption } from "../common";

export function EditDocumentModal({
  doc,
  matters,
  lockedMatterId,
  onClose,
  onSave,
  onDelete
}: {
  doc: ApiDocument;
  matters: ApiMatter[];
  lockedMatterId?: string;
  onClose: () => void;
  onSave: (docId: string, payload: { name: string; state: string; matter_id: string | null }) => Promise<void>;
  onDelete?: (docId: string) => Promise<void>;
}) {
  const [name, setName] = useState(doc.name);
  const [matterId, setMatterId] = useState<string>(doc.matter_id || "");
  const [state, setState] = useState(doc.state);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const lockedMatter = lockedMatterId ? matters.find((m) => m.id === lockedMatterId) : null;

  const matterOptions = useMemo<SearchableOption[]>(
    () => [
      { value: "", label: "General Chambers (Unlinked / Common Library)" },
      ...matters.map((m) => ({
        value: m.id,
        label: m.title,
        sublabel: m.case_number || m.court_forum || undefined,
        badge: m.practice_area,
        badgeTone: "teal" as const
      }))
    ],
    [matters]
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave(doc.id, {
        name: name.trim(),
        state,
        matter_id: matterId ? matterId : null
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const createdDate = new Date(doc.created_at);
  const formattedDate = !isNaN(createdDate.getTime())
    ? createdDate.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
    : "Recent";

  return (
    <div className="modal-layer" style={{ zIndex: 1350 }}>
      <div className="drawer-scrim" onClick={onClose} style={{ zIndex: 1351 }} />
      <div className="task-modal" style={{ background: "white", padding: 24, borderRadius: 12, width: "min(520px, 94%)", zIndex: 1352, position: "relative" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: "var(--app-ink)", display: "flex", alignItems: "center", gap: 8 }}>
              <Edit2 size={18} style={{ color: "var(--app-teal)" }} /> Edit Document Details & Rename
            </h2>
            <small style={{ color: "var(--app-muted)", fontSize: 11 }}>Update document title, case linkage, or procedural approval stage.</small>
          </div>
          <button className="icon-button" onClick={onClose}><X size={16} /></button>
        </div>

        <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
          {/* DOCUMENT NAME */}
          <label style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>
                Document Name / Title <span style={{ color: "#ef4444" }}>*</span>
              </span>
              {attemptedSubmit && !name.trim() && (
                <span style={{ fontSize: 10, color: "#dc2626", fontWeight: 600 }}>Compulsory</span>
              )}
            </div>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{
                padding: "9px 12px",
                border: attemptedSubmit && !name.trim() ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                borderRadius: 8,
                fontSize: 12,
                color: "var(--app-ink)",
                background: attemptedSubmit && !name.trim() ? "#fff5f5" : "white",
                transition: "all 0.15s ease"
              }}
            />
            {attemptedSubmit && !name.trim() && (
              <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 2 }}>
                <AlertCircle size={12} style={{ flexShrink: 0 }} /> Compulsory: Document Name / Title cannot be empty
              </span>
            )}
          </label>

          {/* LINKED MATTER */}
          <div style={{ display: "grid", gap: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)", display: "flex", alignItems: "center", gap: 5 }}>
              <Link2 size={13} style={{ color: "var(--app-teal)" }} /> Linked Matter {lockedMatter ? "*" : "(Optional)"}
            </span>
            {lockedMatter ? (
              <LockedContextBadge
                label={lockedMatter.title}
                sublabel={lockedMatter.court_forum || lockedMatter.practice_area || undefined}
                tag="Locked to this matter"
              />
            ) : (
              <SearchableSelect
                options={matterOptions}
                value={matterId}
                onChange={setMatterId}
                placeholder="General Chambers (Unlinked / Common Library)"
                searchPlaceholder="Search matters by title, forum, case no..."
                itemName="matters"
                allowClear
              />
            )}
          </div>

          {/* DOCUMENT STATE */}
          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>Document State</span>
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              style={{
                padding: "9px 12px",
                border: "1px solid var(--app-border)",
                borderRadius: 8,
                fontSize: 12,
                color: "var(--app-ink)",
                background: "white"
              }}
            >
              <option value="review">Review (Pending Advocate Say)</option>
              <option value="approved">Approved (Ready for Court Filing)</option>
              <option value="final">Final (Court Stamped / Record)</option>
              <option value="draft">Draft (Chambers Work in Progress)</option>
              <option value="certified_copy">Certified Copy (True Court Copy)</option>
            </select>
          </label>

          {/* TECHNICAL & AUDIT STRIP */}
          <div className="doc-audit-strip">
            <div className="doc-audit-item">
              <span>File Size</span>
              <strong>{(doc.size_bytes / 1024).toFixed(1)} KB</strong>
            </div>
            <div className="doc-audit-item">
              <span>MIME Type</span>
              <strong>{doc.mime_type || "document"}</strong>
            </div>
            <div className="doc-audit-item">
              <span>Version</span>
              <strong>v{doc.version}</strong>
            </div>
            <div className="doc-audit-item">
              <span>Uploaded At</span>
              <strong>{formattedDate}</strong>
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="modal-action-footer" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6, flexWrap: "wrap", gap: 10 }}>
            {confirmDelete ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  borderRadius: 8,
                  padding: "8px 12px",
                  gap: 10,
                  width: "100%"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#991b1b", fontSize: 12 }}>
                  <AlertTriangle size={15} style={{ color: "#dc2626", flexShrink: 0 }} />
                  <span>Permanently delete document \"{doc.name}\"?</span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setConfirmDelete(false)}
                    style={{ height: 28, padding: "0 10px", fontSize: 11, borderRadius: 6 }}
                  >
                    Keep doc
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDelete(false);
                      onDelete?.(doc.id);
                      onClose();
                    }}
                    style={{
                      height: 28,
                      padding: "0 12px",
                      fontSize: 11,
                      fontWeight: 600,
                      background: "#dc2626",
                      color: "white",
                      border: "none",
                      borderRadius: 6,
                      cursor: "pointer"
                    }}
                  >
                    Yes, delete
                  </button>
                </div>
              </div>
            ) : (
              <>
                {onDelete ? (
                  <button
                    type="button"
                    className="secondary-button"
                    style={{ color: "var(--app-coral)", borderColor: "var(--app-coral)", display: "inline-flex", alignItems: "center", gap: 5 }}
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 size={13} /> Delete Document
                  </button>
                ) : <span />}

                <div className="modal-action-footer-btns" style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>
                    Cancel
                  </button>
                  <button type="submit" className="primary-button" disabled={saving}>
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
