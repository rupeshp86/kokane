import React, { useMemo, useState } from "react";
import { AlertCircle, Calendar, Copy, FileText, Link2, RotateCcw, ShieldCheck, Tag, UploadCloud, UserRound, X } from "lucide-react";
import type { ApiMatter, ApiUser } from "../../lib/api";
import { LockedContextBadge, SearchableSelect, type SearchableOption } from "../common";

export function DocumentUploadModal({
  matters,
  defaultMatterId,
  user,
  onClose,
  onUpload
}: {
  matters: ApiMatter[];
  defaultMatterId?: string;
  user?: ApiUser | null;
  onClose: () => void;
  onUpload: (file: File, matterId: string | undefined, customName: string, state: string, docDate?: string) => void;
}) {
  const [matterId, setMatterId] = useState(defaultMatterId || "");
  const [file, setFile] = useState<File | null>(null);
  const [customName, setCustomName] = useState("");
  const [docState, setDocState] = useState("review");
  const [docDate, setDocDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const lockedMatter = defaultMatterId ? matters.find((m) => m.id === defaultMatterId) : null;

  const matterOptions = useMemo<SearchableOption[]>(
    () => [
      { value: "", label: "General Chambers (Unlinked / Common Reference)" },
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

  const handleFileSelect = (f: File | null) => {
    setFile(f);
    if (f) {
      setCustomName(f.name);
    }
  };

  const applyPresetPrefix = (prefix: string) => {
    if (!file) return;
    const dotIdx = file.name.lastIndexOf(".");
    const ext = dotIdx !== -1 ? file.name.slice(dotIdx) : "";
    let base = customName.replace(/\.[^/.]+$/, "").trim();
    // remove previous preset if already present
    base = base.replace(/^(Bail Application|Court Order|Written Statement|Vakalatnama|Sale Deed|7\/12 Extract|Legal Notice)\s*[-·]\s*/i, "");
    setCustomName(`${prefix} - ${base}${ext}`);
  };

  const resetToOriginal = () => {
    if (file) setCustomName(file.name);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    if (!file || !customName.trim()) {
      return;
    }
    const nameToSend = customName.trim() || file.name;
    onUpload(file, matterId || undefined, nameToSend, docState, docDate);
  };

  return (
    <div className="modal-layer">
      <div className="drawer-scrim" onClick={onClose} />
      <div className="task-modal upload-document-modal" style={{ background: "white", borderRadius: 12, width: "min(540px, 94%)", zIndex: 100, position: "relative", maxHeight: "calc(100vh - 40px)", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, color: "var(--app-ink)", display: "flex", alignItems: "center", gap: 8 }}>
              <UploadCloud size={20} style={{ color: "var(--app-teal)" }} /> Upload & Secure Case Document
            </h2>
            <small style={{ color: "var(--app-muted)", fontSize: 11 }}>Configure document name, matter link, and practice workflow state.</small>
          </div>
          <button className="icon-button" onClick={onClose}><X size={16} /></button>
        </div>

        <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
          {/* FILE PICKER / DRAG ZONE */}
          <div style={{ display: "grid", gap: 5 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)", display: "flex", alignItems: "center", gap: 4 }}>
                Document Attachment <span style={{ color: "#ef4444" }}>*</span>
              </span>
              <span style={{ fontSize: 10, color: attemptedSubmit && !file ? "#dc2626" : "var(--app-muted)", fontWeight: attemptedSubmit && !file ? 600 : 400 }}>
                {file ? "File attached" : attemptedSubmit && !file ? "Compulsory field missing" : "Compulsory"}
              </span>
            </div>
            <div
              className={`upload-zone ${isDragOver ? "drag-active" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                const dropped = e.dataTransfer.files?.[0] || null;
                if (dropped) handleFileSelect(dropped);
              }}
              style={{
                padding: 20,
                textAlign: "center",
                border: attemptedSubmit && !file ? "2px dashed #ef4444" : "2px dashed",
                borderColor: attemptedSubmit && !file ? "#ef4444" : file ? "var(--app-teal)" : "var(--app-border)",
                borderRadius: 10,
                background: attemptedSubmit && !file ? "#fff5f5" : file ? "var(--app-teal-soft)" : "#fafbfc",
                cursor: "pointer",
                position: "relative",
                transition: "all 0.15s ease"
              }}
            >
              <input
                type="file"
                onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
                style={{
                  position: "absolute",
                  inset: 0,
                  opacity: 0,
                  cursor: "pointer",
                  width: "100%",
                  height: "100%"
                }}
              />
              {file ? (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
                  <span className="file-icon teal"><FileText size={20} /></span>
                  <div style={{ textAlign: "left" }}>
                    <strong style={{ fontSize: 12, color: "var(--app-ink)", display: "block" }}>{file.name}</strong>
                    <small style={{ color: "var(--app-slate)", fontSize: 10 }}>
                      {(file.size / 1024).toFixed(1)} KB · {file.type || "Document file"}
                    </small>
                  </div>
                  <span className="status-chip teal" style={{ marginLeft: "auto", fontSize: 9 }}>Ready</span>
                </div>
              ) : (
                <>
                  <UploadCloud size={30} style={{ color: attemptedSubmit && !file ? "#ef4444" : "var(--app-teal)", margin: "0 auto 6px" }} />
                  <strong style={{ display: "block", fontSize: 12, color: attemptedSubmit && !file ? "#b91c1c" : "var(--app-ink)" }}>
                    Choose a file or drag & drop here
                  </strong>
                  <span style={{ fontSize: 10, color: attemptedSubmit && !file ? "#dc2626" : "var(--app-muted)" }}>
                    {attemptedSubmit && !file ? "A document file must be attached to proceed" : "PDF, Word (.docx), Plain Text, or Images up to 20MB"}
                  </span>
                </>
              )}
            </div>
            {attemptedSubmit && !file && (
              <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 2 }}>
                <AlertCircle size={12} style={{ flexShrink: 0 }} /> Compulsory: Please choose or drop a case document file
              </span>
            )}
          </div>

          {/* EDITABLE DOCUMENT NAME / TITLE */}
          <label style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>
                Document Name / Title <span style={{ color: "#ef4444" }}>*</span>
              </span>
              {file && (
                <button
                  type="button"
                  onClick={resetToOriginal}
                  style={{ background: "none", border: 0, color: "var(--app-teal)", fontSize: 10, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3 }}
                >
                  <RotateCcw size={10} /> Reset to filename
                </button>
              )}
            </div>
            <input
              required
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g. Regular Bail Application - Court Stamped Copy.pdf"
              style={{
                padding: "9px 12px",
                border: attemptedSubmit && !customName.trim() ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                borderRadius: 8,
                fontSize: 12,
                color: "var(--app-ink)",
                background: attemptedSubmit && !customName.trim() ? "#fff5f5" : "white",
                transition: "all 0.15s ease"
              }}
            />
            {attemptedSubmit && !customName.trim() && (
              <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 2 }}>
                <AlertCircle size={12} style={{ flexShrink: 0 }} /> Compulsory: Document Name / Title cannot be empty
              </span>
            )}
          </label>

          {/* QUICK PRESET CHIPS */}
          {file && (
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 10, color: "var(--app-muted)", marginRight: 2 }}>Quick Presets:</span>
              {[
                { label: "Bail Application", prefix: "Bail Application" },
                { label: "Court Order", prefix: "Court Order" },
                { label: "Written Statement", prefix: "Written Statement" },
                { label: "Vakalatnama", prefix: "Vakalatnama" },
                { label: "Sale Deed", prefix: "Sale Deed" },
                { label: "7/12 Extract", prefix: "7-12 Extract" },
                { label: "Legal Notice", prefix: "Legal Notice" }
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="upload-preset-chip"
                  onClick={() => applyPresetPrefix(p.prefix)}
                >
                  <Tag size={10} /> {p.label}
                </button>
              ))}
            </div>
          )}

          {/* LINKED MATTER */}
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)", display: "flex", alignItems: "center", gap: 5 }}>
                <Link2 size={13} style={{ color: "var(--app-teal)" }} /> Linked Legal Matter {lockedMatter ? "*" : "(Optional)"}
              </span>
              <span style={{ fontSize: 10, color: "var(--app-muted)" }}>
                {lockedMatter ? "Locked to current matter" : matterId ? "Linked to matter" : "General chamber document"}
              </span>
            </div>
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
                placeholder="General Chambers (Unlinked / Common Reference)"
                searchPlaceholder="Search matters by title, case no, forum..."
                itemName="matters"
                allowClear
              />
            )}
            <span style={{ fontSize: 10, color: "var(--app-muted)" }}>
              {lockedMatter
                ? "This document will be automatically indexed under the case repository of this matter."
                : "Link to an active matter to store under case files, or leave as General Chambers for chamber-wide precedents."}
            </span>
          </div>

          {/* DOCUMENT DATE & WORKFLOW STATE */}
          <div className="modal-two-col-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)", display: "flex", alignItems: "center", gap: 5 }}>
                <Calendar size={13} style={{ color: "var(--app-muted)" }} /> Document / Filing Date
              </span>
              <input
                type="date"
                value={docDate}
                onChange={(e) => setDocDate(e.target.value)}
                style={{
                  padding: "8px 10px",
                  border: "1px solid var(--app-border)",
                  borderRadius: 8,
                  fontSize: 12,
                  color: "var(--app-ink)"
                }}
              />
            </label>

            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>Workflow State</span>
              <select
                value={docState}
                onChange={(e) => setDocState(e.target.value)}
                style={{
                  padding: "8px 10px",
                  border: "1px solid var(--app-border)",
                  borderRadius: 8,
                  fontSize: 12,
                  color: "var(--app-ink)",
                  background: "white"
                }}
              >
                <option value="review">Review (Pending Advocate Say)</option>
                <option value="approved">Approved (Ready for Filing)</option>
                <option value="final">Final (Court Stamped / Record)</option>
                <option value="draft">Draft (Chambers Work in Progress)</option>
                <option value="certified_copy">Certified Copy (True Court Copy)</option>
              </select>
            </label>
          </div>

          {/* AUDIT & SECURITY STRIP */}
          <div style={{ background: "#f8fafb", border: "1px solid var(--app-border)", borderRadius: 8, padding: "9px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6, fontSize: 10 }}>
            <span style={{ color: "var(--app-slate)", display: "flex", alignItems: "center", gap: 5 }}>
              <UserRound size={12} style={{ color: "var(--app-teal)" }} />
              Uploaded by: <strong>{user?.full_name || "Mangesh Kokane (Managing Advocate)"}</strong>
            </span>
            <span style={{ color: "var(--app-muted)", display: "flex", alignItems: "center", gap: 4 }}>
              <ShieldCheck size={12} style={{ color: "var(--app-teal)" }} /> SHA-256 Encrypted Vault
            </span>
          </div>

          {/* VALIDATION WARNING BANNER */}
          {attemptedSubmit && (!file || !customName.trim()) && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #f87171",
                borderRadius: 8,
                padding: "9px 12px",
                display: "flex",
                alignItems: "center",
                gap: 8,
                color: "#b91c1c",
                fontSize: 11
              }}
            >
              <AlertCircle size={14} style={{ flexShrink: 0, color: "#dc2626" }} />
              <span>
                <strong>Compulsory fields missing:</strong> Please {!file ? "select a document file" : ""} {!file && !customName.trim() ? "and " : ""} {!customName.trim() ? "enter a document title" : ""} before uploading.
              </span>
            </div>
          )}

          {/* ACTION BUTTONS */}
          <div className="modal-action-footer" style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4, flexWrap: "wrap" }}>
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}
            >
              <UploadCloud size={15} /> Upload & Secure Document
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
