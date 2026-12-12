import React from "react";
import { AlertTriangle, Calendar, CheckCircle2, Circle, Gavel } from "lucide-react";
import type { CalendarEventRecord, NavKey, Task } from "../../types";
import { PanelHeader } from "../common";
import { getTaskOverdueInfo } from "./TasksView";

export function MyDayView({
  tasks,
  events,
  onRecordHearing,
  onToggleTask,
  onNavigate
}: {
  tasks: Task[];
  events: CalendarEventRecord[];
  onRecordHearing: () => void;
  onToggleTask: (task: Task) => void;
  onNavigate: (key: NavKey) => void;
}) {
  const openTasks = tasks.filter((t) => t.status !== "Completed");

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">MY DAY · FOCUS & WORKFLOW</span>
          <h1>Daily Practice Schedule & Focus</h1>
          <p>Track your court commitments, assigned tasks, and pending reviews.</p>
        </div>
        <button className="primary-button" onClick={onRecordHearing}><Gavel size={16} /> Record hearing</button>
      </div>

      <div className="day-layout">
        <section className="panel day-timeline">
          <PanelHeader eyebrow="SCHEDULE" title="Today's commitments" action="" />
          <div style={{ display: "grid", gap: 14, padding: "16px 20px" }}>
            {events.slice(0, 4).map((e) => (
              <div
                key={e.id}
                onClick={() => onNavigate("calendar")}
                style={{ display: "flex", gap: 14, borderLeft: "3px solid var(--app-teal)", paddingLeft: 12, paddingBottom: 8, cursor: "pointer" }}
                title="Click to view details in Court Calendar"
              >
                <span style={{ fontSize: 12, fontWeight: 700, minWidth: 65, color: "var(--app-slate)" }}>{e.time}</span>
                <div>
                  <span className={`status-chip ${e.tone}`}>{e.kind}</span>
                  <h4 style={{ margin: "4px 0", fontSize: 13 }}>{e.title}</h4>
                  <p style={{ margin: 0, fontSize: 11, color: "var(--app-muted)" }}>{e.detail || e.matter}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <aside className="day-side">
          <section className="panel day-queue">
            <PanelHeader eyebrow="ACTIVE WORK" title="Due today" action="All tasks" onAction={() => onNavigate("tasks")} />
            <div className="compact-task-list" style={{ padding: 12 }}>
              {openTasks.slice(0, 5).map((t) => {
                const overdueInfo = getTaskOverdueInfo(t);
                return (
                  <div
                    key={t.id}
                    onClick={() => onNavigate("tasks")}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "8px 8px",
                      borderBottom: "1px solid var(--app-border)",
                      borderLeft: overdueInfo.isOverdue ? "3px solid #dc2626" : "3px solid transparent",
                      background: overdueInfo.isOverdue ? "#fffcfc" : "transparent",
                      borderRadius: overdueInfo.isOverdue ? 4 : 0,
                      cursor: "pointer",
                      marginBottom: overdueInfo.isOverdue ? 2 : 0
                    }}
                    title={`Click to view in Tasks register${overdueInfo.isOverdue ? ` (${overdueInfo.label})` : ""}`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleTask(t);
                      }}
                      style={{ background: "transparent", border: 0, cursor: "pointer", color: t.status === "Completed" ? "var(--app-teal)" : overdueInfo.isOverdue ? "#dc2626" : "var(--app-muted)" }}
                    >
                      {t.status === "Completed" ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    </button>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong
                        style={{
                          fontSize: 11,
                          display: "block",
                          textDecoration: t.status === "Completed" ? "line-through" : "none",
                          color: t.status === "Completed" ? "var(--app-muted)" : overdueInfo.isOverdue ? "#7f1d1d" : "var(--app-ink)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap"
                        }}
                      >
                        {t.title}
                      </strong>
                      <small style={{ color: overdueInfo.isOverdue ? "#991b1b" : "var(--app-muted)", fontSize: 10, display: "flex", alignItems: "center", gap: 4, fontWeight: overdueInfo.isOverdue ? 600 : 400 }}>
                        {overdueInfo.isOverdue && <AlertTriangle size={10} color="#dc2626" />}
                        <span>{overdueInfo.isOverdue ? overdueInfo.label : t.matter} · {t.due}</span>
                      </small>
                    </div>
                    <span className={`status-chip ${overdueInfo.isOverdue ? "coral" : t.priority === "Critical" ? "coral" : "slate"}`} style={{ fontSize: 9 }}>
                      {overdueInfo.isOverdue ? "Overdue" : t.priority}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
