import React, { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, MessageSquare, X } from "lucide-react";
import type { ApiMatter } from "../../lib/api";
import type { Task } from "../../types";
import { LockedContextBadge, SearchableSelect, type SearchableOption } from "../common";

export function CreateTaskModal({
  matters,
  tasks,
  defaultMatterId,
  defaultTitle = "",
  defaultPriority = "Normal",
  defaultDueDate = "",
  defaultDueTime = "11:00",
  sourceMessageId,
  sourceText,
  onClose,
  onSave
}: {
  matters: ApiMatter[];
  tasks: Task[];
  defaultMatterId?: string;
  defaultTitle?: string;
  defaultPriority?: Task["priority"];
  defaultDueDate?: string;
  defaultDueTime?: string;
  sourceMessageId?: string;
  sourceText?: string;
  onClose: () => void;
  onSave: (draft: {
    title: string;
    matterId?: string;
    priority: Task["priority"];
    due: string;
    dependsOn?: string[];
    sourceMessageId?: string;
  }) => void;
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [matterId, setMatterId] = useState(defaultMatterId || matters[0]?.id || "");
  const [priority, setPriority] = useState<Task["priority"]>(defaultPriority);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [dueDate, setDueDate] = useState(() => {
    if (defaultDueDate) return defaultDueDate;
    // Default to tomorrow
    const d = new Date(2026, 10, 24);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  });
  const [dueTime, setDueTime] = useState(defaultDueTime || "11:00");
  const [dependsOnId, setDependsOnId] = useState("");

  const lockedMatter = defaultMatterId ? matters.find((m) => m.id === defaultMatterId) : null;

  const candidateTasks = useMemo(() => {
    if (!matterId) return tasks;
    return tasks.filter((t) => t.matterId === matterId || !t.matterId);
  }, [tasks, matterId]);

  const matterOptions = useMemo<SearchableOption[]>(
    () => [
      { value: "", label: "No matter linked (General practice)" },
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

  const candidateTaskOptions = useMemo<SearchableOption[]>(
    () => [
      { value: "", label: "No dependency (Start immediately)" },
      ...candidateTasks.map((t) => ({
        value: t.id,
        label: t.title,
        sublabel: t.matter,
        badge: t.priority,
        badgeTone: t.priority === "Critical" ? ("coral" as const) : t.priority === "High" ? ("gold" as const) : ("slate" as const),
        meta: t.status
      }))
    ],
    [candidateTasks]
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    if (!title.trim()) return;
    const dueIso = dueDate ? `${dueDate}T${dueTime || "10:00"}:00` : "";
    onSave({
      title: title.trim(),
      matterId: matterId || undefined,
      priority,
      due: dueIso,
      dependsOn: dependsOnId ? [dependsOnId] : [],
      sourceMessageId
    });
  };

  return (
    <div
      className="modal-layer active"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-task-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.55)",
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1050,
        padding: "16px"
      }}
    >
      <div
        className="modal-shell task-modal"
        style={{
          width: "100%",
          maxWidth: 580,
          background: "white",
          borderRadius: 14,
          boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(0, 0, 0, 0.06)",
          display: "flex",
          flexDirection: "column",
          maxHeight: "90vh",
          overflow: "visible",
          position: "relative"
        }}
      >
        {/* Modal Header */}
        <div
          className="modal-header"
          style={{
            padding: "18px 24px",
            borderBottom: "1px solid var(--app-border, #e2e8f0)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#fafbfc",
            borderTopLeftRadius: 14,
            borderTopRightRadius: 14
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: "var(--app-teal-soft, #f0fdfa)",
                display: "grid",
                placeItems: "center",
                color: "var(--app-teal, #137f7d)",
                boxShadow: "0 1px 3px rgba(19, 127, 125, 0.12)"
              }}
            >
              {sourceMessageId ? <MessageSquare size={20} /> : <CheckCircle2 size={20} />}
            </div>
            <div>
              <h2 id="create-task-modal-title" style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--app-ink, #0f172a)", letterSpacing: "-0.01em" }}>
                {sourceMessageId ? "Convert Discussion to Actionable Task" : "Create New Task"}
              </h2>
              <div style={{ fontSize: 11, color: "var(--app-muted, #64748b)", marginTop: 2 }}>
                {sourceMessageId ? "Confirm task title, due date & time, priority, and dependencies" : "Plan chamber work, assign priority, and set deadlines"}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            title="Close modal"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: "1px solid var(--app-border, #e2e8f0)",
              background: "white",
              display: "grid",
              placeItems: "center",
              color: "var(--app-slate, #64748b)",
              cursor: "pointer",
              transition: "all 0.15s ease"
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, margin: 0 }}>
          <div
            className="modal-body"
            style={{
              padding: "20px 24px",
              display: "flex",
              flexDirection: "column",
              gap: 16,
              overflowY: "auto",
              overflowX: "visible"
            }}
          >
            {sourceText && (
              <div
                style={{
                  background: "#f0fdf9",
                  border: "1px solid #cceee8",
                  borderRadius: 8,
                  padding: "10px 14px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10
                }}
              >
                <MessageSquare size={15} style={{ color: "var(--app-teal)", flexShrink: 0, marginTop: 2 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "var(--app-teal)", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                    Source Discussion Message
                  </div>
                  <p
                    style={{
                      margin: "4px 0 0",
                      fontSize: 12,
                      color: "var(--app-ink)",
                      fontStyle: "italic",
                      lineHeight: 1.45,
                      wordBreak: "break-word"
                    }}
                  >
                    "{sourceText.length > 180 ? sourceText.slice(0, 177) + "..." : sourceText}"
                  </p>
                </div>
              </div>
            )}

            {/* Task Title */}
            <div className="modal-form-group">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
                <label
                  className="modal-form-label"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    margin: 0,
                    whiteSpace: "nowrap"
                  }}
                >
                  <span>Task Title</span>
                  <span style={{ color: "#ef4444", fontWeight: 700, fontSize: 13, lineHeight: 1 }}>*</span>
                </label>
                {attemptedSubmit && !title.trim() && (
                  <span style={{ color: "#dc2626", fontSize: 11, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 3 }}>
                    <AlertCircle size={12} /> Compulsory
                  </span>
                )}
              </div>
              <input
                className="modal-form-input"
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Review remand papers and finalise bail brief"
                style={{
                  border: attemptedSubmit && !title.trim() ? "1.5px solid #ef4444" : undefined,
                  background: attemptedSubmit && !title.trim() ? "#fff5f5" : undefined,
                  transition: "all 0.15s ease"
                }}
              />
              {attemptedSubmit && !title.trim() && (
                <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                  <AlertCircle size={12} /> Compulsory: Task title cannot be empty
                </span>
              )}
            </div>

            {/* Linked Matter */}
            <div className="modal-form-group">
              <label className="modal-form-label" style={{ display: "inline-flex", alignItems: "center", gap: 4, margin: 0 }}>
                Linked Matter
              </label>
              {lockedMatter ? (
                <LockedContextBadge
                  label={lockedMatter.title}
                  sublabel={lockedMatter.court_forum || lockedMatter.practice_area || undefined}
                  tag="Pre-selected from Matter"
                />
              ) : (
                <SearchableSelect
                  options={matterOptions}
                  value={matterId}
                  onChange={setMatterId}
                  placeholder="Select linked matter..."
                  searchPlaceholder="Type matter title, case number, forum..."
                  itemName="matters"
                  allowClear
                />
              )}
            </div>

            {/* Priority & Pre-requisite / Dependency - Symmetric 1fr 1fr */}
            <div className="modal-two-col-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div className="modal-form-group">
                <label className="modal-form-label" style={{ display: "inline-flex", alignItems: "center", gap: 4, margin: 0 }}>
                  Priority
                </label>
                <select className="modal-form-select" value={priority} onChange={(e) => setPriority(e.target.value as any)}>
                  <option value="Normal">Normal</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
              <div className="modal-form-group">
                <label className="modal-form-label" style={{ display: "inline-flex", alignItems: "center", gap: 4, margin: 0 }}>
                  Pre-requisite / Dependency
                </label>
                <SearchableSelect
                  options={candidateTaskOptions}
                  value={dependsOnId}
                  onChange={setDependsOnId}
                  placeholder="Select dependency (Optional)..."
                  searchPlaceholder="Type to search tasks..."
                  itemName="tasks"
                  allowClear
                />
              </div>
            </div>

            {/* Due Date & Due Time - Symmetric 1fr 1fr */}
            <div className="modal-two-col-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div className="modal-form-group">
                <label className="modal-form-label" style={{ display: "inline-flex", alignItems: "center", gap: 4, margin: 0 }}>
                  Due Date (Calendar)
                </label>
                <input type="date" className="modal-form-input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
              <div className="modal-form-group">
                <label className="modal-form-label" style={{ display: "inline-flex", alignItems: "center", gap: 4, margin: 0 }}>
                  Due Time
                </label>
                <input type="time" className="modal-form-input" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
              </div>
            </div>

            {attemptedSubmit && !title.trim() && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 6, color: "#b91c1c", fontSize: 11 }}>
                <AlertCircle size={14} style={{ flexShrink: 0 }} />
                <span>Please complete the compulsory Task Title before proceeding.</span>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div
            className="modal-footer modal-action-footer"
            style={{
              padding: "16px 24px",
              borderTop: "1px solid var(--app-border, #e2e8f0)",
              background: "#fafbfc",
              borderBottomLeftRadius: 14,
              borderBottomRightRadius: 14,
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              alignItems: "center"
            }}
          >
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              style={{ height: 38, padding: "0 16px", borderRadius: 8, fontSize: 13, fontWeight: 600 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              style={{ height: 38, padding: "0 20px", borderRadius: 8, fontSize: 13, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              {sourceMessageId ? "Confirm & Create Task" : "Create task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
