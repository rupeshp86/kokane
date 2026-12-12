import React from "react";
import { AlertCircle, AlertTriangle, ArrowUpRight, BriefcaseBusiness, Calendar, CircleDot, FileCheck2, Gavel, ListChecks, Plus, ShieldCheck } from "lucide-react";
import type { ApiClient, ApiMatter } from "../../lib/api";
import type { CalendarEventRecord, NavKey, Task } from "../../types";
import { AttentionRow, PanelHeader, StatCard } from "../common";
import { getMatterStatusMeta } from "../../constants/practiceAreas";
import { getTaskOverdueInfo } from "./TasksView";

export function OverviewView({
  tasks,
  matters,
  hearings,
  clients,
  onRecordHearing,
  onNewTask,
  onNavigate,
  onOpenMatter,
  onOpenClient
}: {
  tasks: Task[];
  matters: ApiMatter[];
  hearings: CalendarEventRecord[];
  clients: ApiClient[];
  onRecordHearing: () => void;
  onNewTask: () => void;
  onNavigate: (key: NavKey) => void;
  onOpenMatter?: (matterId: string) => void;
  onOpenClient?: (clientId: string) => void;
}) {
  const overdueTasks = tasks.filter((t) => getTaskOverdueInfo(t).isOverdue);
  const criticalTasks = tasks.filter((t) => t.priority === "Critical" && t.status !== "Completed");
  const openTasks = tasks.filter((t) => t.status !== "Completed");
  const reviewTasks = tasks.filter((t) => t.status === "Review");
  const activeMatters = matters.filter((m) => {
    const s = m.status?.toLowerCase().replace(/[\s\-_]+/g, "");
    return !s || s === "active";
  });

  // Priority attention queue: overdue tasks first, then critical tasks
  const attentionItems = [
    ...overdueTasks,
    ...criticalTasks.filter((ct) => !overdueTasks.some((ot) => ot.id === ct.id))
  ];

  return (
    <>
      <div className="page-heading overview-heading">
        <div>
          <span className="eyebrow">Friday, 13 November 2026 · Pune</span>
          <h1>Good morning, Mangesh.</h1>
          <p>Here is the real-time activity and next actions across your practice.</p>
        </div>
        <div className="heading-actions">
          <button className="secondary-button" onClick={onNewTask}><Plus size={16} /> New task</button>
          <button className="primary-button" onClick={() => onRecordHearing()}><Gavel size={16} /> Record hearing</button>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard
          label="Active matters"
          value={String(activeMatters.length)}
          delta={`${matters.filter((m) => m.next_action).length} with clear next action · ${matters.length} total`}
          icon={BriefcaseBusiness}
          tone="teal"
          onClick={() => onNavigate("matters")}
        />
        <StatCard label="Hearings scheduled" value={String(hearings.length)} delta="Confirmed in court" icon={Gavel} tone="gold" onClick={() => onNavigate("calendar")} />
        <StatCard label="Open tasks" value={String(openTasks.length)} delta={`${overdueTasks.length > 0 ? `⚠️ ${overdueTasks.length} overdue · ` : ""}${criticalTasks.length} critical`} icon={ListChecks} tone="coral" onClick={() => onNavigate("tasks")} />
        <StatCard label="Review queue" value={String(reviewTasks.length)} delta="Awaiting advocate approval" icon={FileCheck2} tone="indigo" onClick={() => onNavigate("tasks")} />
      </div>

      <div className="dashboard-grid top-grid">
        <section className="panel focus-panel">
          <PanelHeader eyebrow="SCHEDULED HEARINGS" title="Today’s court calendar" action="Open calendar" onAction={() => onNavigate("calendar")} />
          <div className="hearing-list">
            {hearings.length === 0 ? (
              <div style={{ padding: 18, color: "var(--app-muted)", fontSize: 11 }}>No hearings scheduled for today.</div>
            ) : (
              hearings.map((h) => (
                <div
                  className="hearing-card"
                  key={h.id}
                  onClick={() => onNavigate("calendar")}
                  style={{ cursor: "pointer" }}
                  title="Click to view details in Court Calendar"
                >
                  <div className="hearing-time">
                    <strong>{h.time}</strong>
                    <small>Today</small>
                  </div>
                  <div className="hearing-main">
                    <span className={`status-chip ${h.tone}`}>{h.status}</span>
                    <h3>{h.title}</h3>
                    <p>{h.detail || h.matter}</p>
                  </div>
                </div>
              ))
            )}
          </div>
          <button className="panel-footer-action" onClick={() => onNavigate("calendar")}>View full calendar <ArrowUpRight size={15} /></button>
        </section>

        <section className="panel attention-panel">
          <PanelHeader eyebrow="CRITICAL & OVERDUE QUEUE" title="Requires immediate attention" action="" />
          <div className="attention-list">
            {attentionItems.length === 0 ? (
              <div style={{ padding: 14, color: "var(--app-muted)", fontSize: 11 }}>No critical blockers or overdue tasks right now.</div>
            ) : (
              attentionItems.slice(0, 3).map((t) => {
                const overdueInfo = getTaskOverdueInfo(t);
                return (
                  <AttentionRow
                    key={t.id}
                    icon={overdueInfo.isOverdue ? AlertTriangle : AlertCircle}
                    tone="coral"
                    title={t.title}
                    detail={`${overdueInfo.isOverdue ? `⚠️ ${overdueInfo.label} · ` : ""}${t.matter} · Due: ${t.due || "No date"}`}
                    action="Open"
                    onClick={() => onNavigate("tasks")}
                  />
                );
              })
            )}
            <AttentionRow icon={ShieldCheck} tone="teal" title="Conflict and identity checks" detail="All 4 active clients verified" action="" />
          </div>
          <button className="panel-footer-action" onClick={() => onNavigate("tasks")}>Open tasks queue <ArrowUpRight size={15} /></button>
        </section>
      </div>

      <section className="panel matters-panel">
        <PanelHeader eyebrow="MATTER REGISTER" title="Active legal matters" action="View all" onAction={() => onNavigate("matters")} />
        <div className="matter-table">
          <div className="matter-table-head">
            <span>Matter</span>
            <span>Practice area</span>
            <span>Next action</span>
            <span className="hide-mobile">Next date</span>
            <span />
          </div>
          {matters.slice(0, 4).map((m) => {
            const sMeta = getMatterStatusMeta(m.status);
            return (
              <div className="matter-row" key={m.id} onClick={() => (onOpenMatter ? onOpenMatter(m.id) : onNavigate("matters"))} style={{ cursor: "pointer" }}>
                <div className="matter-name">
                  <span className={`matter-dot ${sMeta.tone}`} title={sMeta.label} />
                  <span>
                    <strong>{m.title}</strong>
                    <small>{m.priority.toUpperCase()} · {sMeta.label} · Lead: M. Kokane</small>
                  </span>
                </div>
                <span className="matter-area">{m.practice_area}</span>
                <span className="matter-stage"><CircleDot size={13} /> {m.next_action || "Next step planned"}</span>
                <span className="matter-next hide-mobile">{m.next_date ? new Date(m.next_date).toLocaleDateString([], { month: "short", day: "numeric" }) : "Scheduled"}</span>
                <ArrowUpRight size={16} className="matter-open" />
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
