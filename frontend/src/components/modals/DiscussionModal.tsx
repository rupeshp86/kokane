import React, { useMemo, useState } from "react";
import { AlertCircle, Check, MessageSquare, X } from "lucide-react";
import type { ApiMatter } from "../../lib/api";
import { SearchableSelect, type SearchableOption } from "../common";

export function DiscussionModal({
  matters,
  defaultMatterId,
  onClose,
  onSave
}: {
  matters: ApiMatter[];
  defaultMatterId?: string;
  onClose: () => void;
  onSave: (draft: { matter_id?: string; title: string; body: string; visibility: string }) => void | Promise<any>;
}) {
  const [matterId, setMatterId] = useState(defaultMatterId || matters[0]?.id || "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState("managing_advocate");
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const matterOptions = useMemo<SearchableOption[]>(
    () => [
      { value: "", label: "General firm note (Unlinked)" },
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

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    if (!title.trim() || !body.trim()) return;
    onSave({ matter_id: matterId || undefined, title: title.trim(), body: body.trim(), visibility });
  };

  const titleInvalid = attemptedSubmit && !title.trim();
  const bodyInvalid = attemptedSubmit && !body.trim();

  return (
    <div className="modal-layer" style={{ zIndex: 1050 }}>
      <div className="drawer-scrim" onClick={onClose} />
      <div
        className="task-modal discussion-modal"
        style={{
          background: "white",
          borderRadius: 14,
          width: "min(520px, 94%)",
          boxSizing: "border-box",
          zIndex: 100,
          position: "relative",
          maxHeight: "calc(100vh - 40px)",
          overflowY: "auto",
          boxShadow: "0 20px 40px rgba(15, 23, 42, 0.22)"
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 22px", borderBottom: "1px solid var(--app-border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: "var(--app-teal-soft)", display: "grid", placeItems: "center", color: "var(--app-teal)", flexShrink: 0 }}>
              <MessageSquare size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--app-ink)" }}>Chamber Strategy Note</h3>
              <div style={{ fontSize: 11, color: "var(--app-muted)", marginTop: 2 }}>Record confidential deliberative notes, client instructions, or case strategy</div>
            </div>
          </div>
          <button className="icon-button" onClick={onClose}><X size={16} /></button>
        </div>

        {/* Form */}
        <form onSubmit={submit} style={{ padding: "20px 22px", display: "grid", gap: 14, boxSizing: "border-box", width: "100%", minWidth: 0 }}>
          <div style={{ width: "100%", minWidth: 0 }}>
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "var(--app-ink)", marginBottom: 5 }}>
              Subject / Title <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Parity grounds & interim relief strategy"
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 8,
                border: titleInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                background: titleInvalid ? "#fff5f5" : "white",
                fontSize: 12.5,
                boxSizing: "border-box",
                transition: "all 0.15s ease"
              }}
            />
            {titleInvalid && (
              <div style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                <AlertCircle size={12} /> Subject / title is required
              </div>
            )}
          </div>

          <div style={{ width: "100%", minWidth: 0 }}>
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "var(--app-ink)", marginBottom: 5 }}>
              Linked Legal Matter (Optional)
            </label>
            <SearchableSelect
              options={matterOptions}
              value={matterId}
              onChange={setMatterId}
              placeholder="General firm note (Unlinked)"
              searchPlaceholder="Search matters by title, case no, forum..."
              itemName="matters"
              allowClear
            />
          </div>

          <div style={{ width: "100%", minWidth: 0 }}>
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "var(--app-ink)", marginBottom: 5 }}>
              Visibility Level
            </label>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid var(--app-border)",
                background: "white",
                fontSize: 12,
                boxSizing: "border-box"
              }}
            >
              <option value="managing_advocate">Managing Advocate Only (Confidential / Restricted)</option>
              <option value="assigned_team">Assigned Legal Team</option>
              <option value="workspace">Entire Chambers</option>
            </select>
          </div>

          <div style={{ width: "100%", minWidth: 0 }}>
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "var(--app-ink)", marginBottom: 5 }}>
              Notes & Legal Analysis <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <textarea
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Confidential observations, research citations, grounds for hearing, and client instructions..."
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 8,
                border: bodyInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                background: bodyInvalid ? "#fff5f5" : "white",
                fontSize: 12,
                boxSizing: "border-box",
                lineHeight: 1.5,
                resize: "vertical",
                transition: "all 0.15s ease"
              }}
            />
            {bodyInvalid && (
              <div style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                <AlertCircle size={12} /> Notes & analysis cannot be empty
              </div>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, marginTop: 4, paddingTop: 14, borderTop: "1px solid var(--app-border)", boxSizing: "border-box", width: "100%" }}>
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              style={{ display: "inline-flex", alignItems: "center", gap: 6, flexShrink: 0, minWidth: 100, whiteSpace: "nowrap" }}
            >
              <Check size={14} /> Save Note
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
