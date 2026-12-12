import React, { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Link2, Lock, MessageSquare, Trash2, X } from "lucide-react";
import type { ApiMatter } from "../../lib/api";
import type { Task } from "../../types";
import { SearchableSelect, type SearchableOption } from "../common";

export function TaskDetailModal({
  task,
  tasks,
  matters,
  onClose,
  onSave,
  onDelete,
  onConnectDependency,
  onDisconnectDependency
}: {
  task: Task;
  tasks: Task[];
  matters: ApiMatter[];
  onClose: () => void;
  onSave: (dirty: Partial<Task>) => void;
  onDelete: () => void;
  onConnectDependency?: (dependsOnId: string) => void;
  onDisconnectDependency?: (dependsOnId: string) => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [status, setStatus] = useState<Task["status"]>(task.status);
  const [priority, setPriority] = useState<Task["priority"]>(task.priority);
  const [matterId, setMatterId] = useState(task.matterId || "");
  const [dueDate, setDueDate] = useState(task.dueRaw ? task.dueRaw.split("T")[0] : "");
  const [dueTime, setDueTime] = useState(task.dueRaw && task.dueRaw.includes("T") ? task.dueRaw.split("T")[1].slice(0, 5) : "10:00");
  const [selectedDepId, setSelectedDepId] = useState("");
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const handleSave = () => {
    setAttemptedSubmit(true);
    if (!title.trim()) return;
    const dirty: Partial<Task> = {};
    if (title.trim() !== task.title) dirty.title = title.trim();
    if (status !== task.status) dirty.status = status;
    if (priority !== task.priority) dirty.priority = priority;
    if (matterId !== (task.matterId || "")) dirty.matterId = matterId;
    if (dueDate) {
      const newIso = `${dueDate}T${dueTime || "10:00"}:00`;
      if (newIso !== task.dueRaw) {
        dirty.dueRaw = newIso;
        dirty.due = new Date(newIso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
      }
    }

    onSave(dirty);
  };

  const candidateDependencies = useMemo(
    () => tasks.filter((t) => t.id !== task.id && !(task.dependsOn || []).includes(t.id)),
    [tasks, task.id, task.dependsOn]
  );

  const depOptions = useMemo<SearchableOption[]>(
    () =>
      candidateDependencies.map((t) => ({
        value: t.id,
        label: t.title,
        sublabel: t.matter,
        badge: t.priority,
        badgeTone: t.priority === "Critical" ? ("coral" as const) : t.priority === "High" ? ("gold" as const) : ("slate" as const),
        meta: `${t.status} ${t.owner || ""}`
      })),
    [candidateDependencies]
  );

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

  return (
    <div
      className="modal-layer active"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-task-modal-title"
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
              <CheckCircle2 size={20} />
            </div>
            <div>
              <h2 id="edit-task-modal-title" style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--app-ink, #0f172a)", letterSpacing: "-0.01em" }}>
                Edit Task
              </h2>
              <div style={{ fontSize: 11, color: "var(--app-muted, #64748b)", marginTop: 2, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span>Task ID: <code style={{ fontFamily: "monospace", color: "var(--app-slate, #334155)", fontWeight: 600, background: "#f1f5f9", padding: "1px 6px", borderRadius: 4 }}>{task.id.slice(0, 8)}</code></span>
                {task.sourceMessageId && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "1px 7px", borderRadius: 4, background: "#f0fdf9", border: "1px solid #cceee8", color: "var(--app-teal)", fontSize: 10, fontWeight: 600 }}>
                    <MessageSquare size={11} /> Linked Discussion Note
                  </span>
                )}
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
        <form
          onSubmit={(e) => { e.preventDefault(); handleSave(); }}
          style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, margin: 0 }}
        >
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

            {/* Status & Priority - Symmetric 1fr 1fr */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div className="modal-form-group">
                <label className="modal-form-label" style={{ display: "inline-flex", alignItems: "center", gap: 4, margin: 0 }}>
                  Status
                </label>
                <select className="modal-form-select" value={status} onChange={(e) => setStatus(e.target.value as any)}>
                  <option value="Planned">Planned</option>
                  <option value="In progress">In progress</option>
                  <option value="Review">Review</option>
                  <option value="Blocked">Blocked</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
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
            </div>

            {/* Linked Matter */}
            <div className="modal-form-group">
              <label className="modal-form-label" style={{ display: "inline-flex", alignItems: "center", gap: 4, margin: 0 }}>
                Linked Matter
              </label>
              <SearchableSelect
                options={matterOptions}
                value={matterId}
                onChange={setMatterId}
                placeholder="Select linked matter..."
                searchPlaceholder="Type matter title, case number, forum..."
                itemName="matters"
                allowClear
              />
            </div>

            {/* Due Date & Due Time - Symmetric 1fr 1fr */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div className="modal-form-group">
                <label className="modal-form-label" style={{ display: "inline-flex", alignItems: "center", gap: 4, margin: 0 }}>
                  Due Date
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

            {/* Upstream Dependencies */}
            <div
              className="task-dep-section"
              style={{
                background: "#f8fafc",
                border: "1px solid var(--app-border, #e2e8f0)",
                borderRadius: 10,
                padding: "14px 16px"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <strong style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink, #0f172a)", display: "flex", alignItems: "center", gap: 6 }}>
                  <Link2 size={14} style={{ color: "var(--app-teal, #137f7d)" }} /> Upstream Dependencies
                </strong>
                <span style={{ fontSize: 11, color: "var(--app-muted, #64748b)" }}>Tasks required before this can proceed</span>
              </div>

              {task.dependsOn && task.dependsOn.length > 0 ? (
                <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
                  {task.dependsOn.map((depId) => {
                    const depTask = tasks.find((t) => t.id === depId);
                    return (
                      <div
                        key={depId}
                        className="task-dep-item"
                        style={{
                          background: "white",
                          border: "1px solid var(--app-border, #e2e8f0)",
                          borderRadius: 8,
                          padding: "8px 12px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          boxShadow: "0 1px 2px rgba(0, 0, 0, 0.03)"
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1 }}>
                          <Lock size={13} color="var(--app-teal)" style={{ flexShrink: 0 }} />
                          <strong style={{ fontSize: 12, color: "var(--app-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {depTask?.title || depId.slice(0, 8)}
                          </strong>
                          <span style={{ color: "var(--app-muted)", fontSize: 11, background: "#f1f5f9", padding: "1px 6px", borderRadius: 4, border: "1px solid #e2e8f0", flexShrink: 0 }}>
                            {depTask?.matter || "General"}
                          </span>
                        </div>
                        {onDisconnectDependency && (
                          <button
                            type="button"
                            className="task-dep-remove"
                            title="Remove dependency"
                            onClick={() => onDisconnectDependency(depId)}
                            style={{
                              marginLeft: 8,
                              border: "none",
                              background: "transparent",
                              color: "#94a3b8",
                              cursor: "pointer",
                              padding: 4,
                              display: "grid",
                              placeItems: "center",
                              borderRadius: 4
                            }}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ fontSize: 11, color: "var(--app-muted, #64748b)", background: "white", padding: "10px 14px", borderRadius: 8, border: "1px dashed var(--app-border, #cbd5e1)", marginBottom: 12 }}>
                  No upstream dependencies. Task can proceed immediately.
                </div>
              )}

              {onConnectDependency && (
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <SearchableSelect
                      options={depOptions}
                      value={selectedDepId}
                      onChange={(val) => {
                        setSelectedDepId(val);
                        if (val) {
                          onConnectDependency(val);
                          setSelectedDepId("");
                        }
                      }}
                      placeholder="Link prerequisite task (search by title, matter)..."
                      searchPlaceholder="Type to search tasks..."
                      itemName="tasks"
                      emptyMessage="No matching prerequisite tasks found"
                      maxVisibleHeight={200}
                    />
                  </div>
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={!selectedDepId}
                    onClick={() => {
                      if (selectedDepId) {
                        onConnectDependency(selectedDepId);
                        setSelectedDepId("");
                      }
                    }}
                    style={{
                      height: 42,
                      padding: "0 14px",
                      fontSize: 12,
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                      opacity: selectedDepId ? 1 : 0.6,
                      borderRadius: 8
                    }}
                  >
                    + Add dependency
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Modal Footer */}
          <div
            className="modal-footer"
            style={{
              padding: "16px 24px",
              borderTop: "1px solid var(--app-border, #e2e8f0)",
              background: "#fafbfc",
              borderBottomLeftRadius: 14,
              borderBottomRightRadius: 14,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            }}
          >
            <button
              type="button"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "#fef2f2",
                color: "#dc2626",
                border: "1px solid #fecaca",
                borderRadius: 8,
                padding: "8px 14px",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.15s ease"
              }}
              onClick={onDelete}
            >
              <Trash2 size={14} /> Delete task
            </button>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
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
                Save changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
