import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BriefcaseBusiness,
  Calendar,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock3,
  Edit2,
  Filter,
  List,
  Lock,
  Plus,
  RotateCcw,
  Search,
  X
} from "lucide-react";
import type { ApiMatter } from "../../lib/api";
import type { Task } from "../../types";
import { PaginationBar } from "../common";

export type DateFilterPreset = "all" | "today" | "tomorrow" | "this-week" | "overdue" | "custom";

// Robust task due-date resolver (reads dueRaw ISO or parses natural string fallbacks)
export function getTaskDate(task: Task): Date | null {
  if (task.dueRaw) {
    const d = new Date(task.dueRaw);
    if (!isNaN(d.getTime())) return d;
  }
  if (task.due) {
    const lower = task.due.toLowerCase();
    const now = new Date();
    if (lower.startsWith("today")) {
      return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
    }
    if (lower.startsWith("tomorrow")) {
      const tom = new Date(now);
      tom.setDate(tom.getDate() + 1);
      return new Date(tom.getFullYear(), tom.getMonth(), tom.getDate(), 12, 0, 0);
    }
    const d = new Date(task.due);
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}

export interface TaskOverdueInfo {
  isOverdue: boolean;
  daysOverdue: number;
  label: string;
}

export function getTaskOverdueInfo(task: Task, referenceToday = new Date()): TaskOverdueInfo {
  if (task.status === "Completed") {
    return { isOverdue: false, daysOverdue: 0, label: "" };
  }
  const taskDate = getTaskDate(task);
  if (!taskDate) {
    return { isOverdue: false, daysOverdue: 0, label: "" };
  }

  // Normalize reference and task date to midnight in local time
  const refMidnight = new Date(referenceToday.getFullYear(), referenceToday.getMonth(), referenceToday.getDate(), 0, 0, 0, 0);
  const taskMidnight = new Date(taskDate.getFullYear(), taskDate.getMonth(), taskDate.getDate(), 0, 0, 0, 0);

  const diffMs = refMidnight.getTime() - taskMidnight.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays > 0) {
    return {
      isOverdue: true,
      daysOverdue: diffDays,
      label: diffDays === 1 ? "Overdue by 1 day" : `Overdue by ${diffDays} days`
    };
  }
  return { isOverdue: false, daysOverdue: 0, label: "" };
}

export function TasksView({
  tasks,
  matters,
  onNewTask,
  onOpenTask,
  onUpdateTask,
  onNavigateToMatter,
  onNotify
}: {
  tasks: Task[];
  matters: ApiMatter[];
  onNewTask: () => void;
  onOpenTask: (id: string) => void;
  onUpdateTask: (id: string, original: Task, dirty: Partial<Task>) => void;
  onNavigateToMatter?: (matterId: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [view, setView] = useState<"List" | "Board">("List");
  const [filter, setFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState<DateFilterPreset>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [search, setSearch] = useState("");
  const [taskPage, setTaskPage] = useState(1);
  const [taskPageSize, setTaskPageSize] = useState(8);

  // Reference calendar boundaries
  const { todayStart, todayEnd, tomStart, tomEnd, weekEnd } = useMemo(() => {
    const now = new Date();
    const tStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const tEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const tmStart = new Date(tStart);
    tmStart.setDate(tmStart.getDate() + 1);
    const tmEnd = new Date(tEnd);
    tmEnd.setDate(tmEnd.getDate() + 1);

    const wEnd = new Date(tStart);
    wEnd.setDate(wEnd.getDate() + 7);
    wEnd.setHours(23, 59, 59, 999);

    return { todayStart: tStart, todayEnd: tEnd, tomStart: tmStart, tomEnd: tmEnd, weekEnd: wEnd };
  }, []);

  // Pre-calculated live counts for date filter pills
  const { todayCount, tomorrowCount, thisWeekCount, overdueCount } = useMemo(() => {
    let td = 0;
    let tm = 0;
    let tw = 0;
    let od = 0;

    tasks.forEach((t) => {
      const d = getTaskDate(t);
      if (d) {
        if (d >= todayStart && d <= todayEnd) td++;
        if (d >= tomStart && d <= tomEnd) tm++;
        if (d >= todayStart && d <= weekEnd) tw++;
        if (d < todayStart && t.status !== "Completed") od++;
      }
    });

    return { todayCount: td, tomorrowCount: tm, thisWeekCount: tw, overdueCount: od };
  }, [tasks, todayStart, todayEnd, tomStart, tomEnd, weekEnd]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      // 1. Status / Priority filter
      if (filter === "Critical" && t.priority !== "Critical") return false;
      if (filter === "Review" && t.status !== "Review") return false;
      if (filter === "Blocked" && t.status !== "Blocked") return false;
      if (filter === "Completed" && t.status !== "Completed") return false;

      // 2. Search query filter
      if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.matter.toLowerCase().includes(search.toLowerCase())) return false;

      // 3. Date filter
      if (dateFilter !== "all") {
        const taskDate = getTaskDate(t);
        if (!taskDate) return false;

        if (dateFilter === "today") {
          if (taskDate < todayStart || taskDate > todayEnd) return false;
        } else if (dateFilter === "tomorrow") {
          if (taskDate < tomStart || taskDate > tomEnd) return false;
        } else if (dateFilter === "this-week") {
          if (taskDate < todayStart || taskDate > weekEnd) return false;
        } else if (dateFilter === "overdue") {
          if (taskDate >= todayStart || t.status === "Completed") return false;
        } else if (dateFilter === "custom") {
          if (customFrom) {
            const fromD = new Date(customFrom + "T00:00:00");
            if (taskDate < fromD) return false;
          }
          if (customTo) {
            const toD = new Date(customTo + "T23:59:59");
            if (taskDate > toD) return false;
          }
        }
      }

      return true;
    });
  }, [tasks, filter, search, dateFilter, customFrom, customTo, todayStart, todayEnd, tomStart, tomEnd, weekEnd]);

  useEffect(() => {
    setTaskPage(1);
  }, [filter, search, dateFilter, customFrom, customTo]);

  const totalTaskPages = Math.max(1, Math.ceil(filteredTasks.length / taskPageSize));
  const currentTaskPage = Math.min(taskPage, totalTaskPages);
  const pagedTasks = filteredTasks.slice((currentTaskPage - 1) * taskPageSize, currentTaskPage * taskPageSize);

  const criticalCount = tasks.filter((t) => t.priority === "Critical" && t.status !== "Completed").length;
  const reviewCount = tasks.filter((t) => t.status === "Review").length;
  const blockedCount = tasks.filter((t) => t.status === "Blocked").length;

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">TASKS · {tasks.filter((t) => t.status !== "Completed").length} OPEN</span>
          <h1>Tasks & Work Plan</h1>
          <p>Prioritise work, track dependencies, and protect court filing deadlines.</p>
        </div>
        <button className="primary-button" onClick={onNewTask}><Plus size={16} /> New task</button>
      </div>

      <div className="task-summary-row">
        <button
          type="button"
          className={`task-summary-card overdue ${dateFilter === "overdue" ? "active" : ""}`}
          onClick={() => setDateFilter(dateFilter === "overdue" ? "all" : "overdue")}
          title={dateFilter === "overdue" ? "Click to clear Overdue filter" : "Filter by Overdue tasks past deadline"}
        >
          <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <AlertTriangle size={13} style={{ color: dateFilter === "overdue" ? "#ffffff" : "#dc2626" }} />
            <span>Overdue</span>
          </span>
          <strong>{overdueCount}</strong>
          <small>{dateFilter === "overdue" ? "✓ Filter Active · Click to clear" : overdueCount > 0 ? `${overdueCount} past deadlines` : "All deadlines protected"}</small>
        </button>
        <button
          type="button"
          className={`task-summary-card critical ${filter === "Critical" ? "active" : ""}`}
          onClick={() => setFilter(filter === "Critical" ? "All" : "Critical")}
          title={filter === "Critical" ? "Click to clear Critical filter" : "Filter by Critical priority"}
        >
          <span>Critical</span>
          <strong>{criticalCount}</strong>
          <small>{filter === "Critical" ? "✓ Filter Active · Click to clear" : "Needs attention"}</small>
        </button>
        <button
          type="button"
          className={`task-summary-card review ${filter === "Review" ? "active" : ""}`}
          onClick={() => setFilter(filter === "Review" ? "All" : "Review")}
          title={filter === "Review" ? "Click to clear In Review filter" : "Filter by Review queue status"}
        >
          <span>In review</span>
          <strong>{reviewCount}</strong>
          <small>{filter === "Review" ? "✓ Filter Active · Click to clear" : "Awaiting approval"}</small>
        </button>
        <button
          type="button"
          className={`task-summary-card blocked ${filter === "Blocked" ? "active" : ""}`}
          onClick={() => setFilter(filter === "Blocked" ? "All" : "Blocked")}
          title={filter === "Blocked" ? "Click to clear Blocked filter" : "Filter by Blocked dependency status"}
        >
          <span>Blocked</span>
          <strong>{blockedCount}</strong>
          <small>{filter === "Blocked" ? "✓ Filter Active · Click to clear" : "Dependency pending"}</small>
        </button>
        <button
          type="button"
          className={`task-summary-card ${filter === "Completed" ? "active" : ""}`}
          onClick={() => setFilter(filter === "Completed" ? "All" : "Completed")}
          title={filter === "Completed" ? "Click to clear Completed filter" : "Filter by Completed status"}
        >
          <span>Completed</span>
          <strong>{tasks.filter((t) => t.status === "Completed").length}</strong>
          <small>{filter === "Completed" ? "✓ Filter Active · Click to clear" : "Done"}</small>
        </button>
      </div>

      <section className="panel task-panel">
        {/* QUICK DATE PRESETS & CUSTOM RANGE */}
        <div className="task-date-pills-row">
          <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-slate)", display: "flex", alignItems: "center", gap: 5, textTransform: "uppercase", letterSpacing: "0.04em" }}>
            <CalendarClock size={13} style={{ color: "var(--app-teal)" }} /> Due Date:
          </span>
          <button
            type="button"
            className={`task-date-pill ${dateFilter === "all" ? "active" : ""}`}
            onClick={() => { setDateFilter("all"); setCustomFrom(""); setCustomTo(""); }}
          >
            All Dates ({tasks.length})
          </button>
          <button
            type="button"
            className={`task-date-pill ${dateFilter === "today" ? "active" : ""}`}
            onClick={() => setDateFilter(dateFilter === "today" ? "all" : "today")}
          >
            📅 Today ({todayCount})
          </button>
          <button
            type="button"
            className={`task-date-pill ${dateFilter === "tomorrow" ? "active" : ""}`}
            onClick={() => setDateFilter(dateFilter === "tomorrow" ? "all" : "tomorrow")}
          >
            Tomorrow ({tomorrowCount})
          </button>
          <button
            type="button"
            className={`task-date-pill ${dateFilter === "this-week" ? "active" : ""}`}
            onClick={() => setDateFilter(dateFilter === "this-week" ? "all" : "this-week")}
          >
            This Week ({thisWeekCount})
          </button>
          <button
            type="button"
            className={`task-date-pill overdue ${dateFilter === "overdue" ? "active" : ""}`}
            onClick={() => setDateFilter(dateFilter === "overdue" ? "all" : "overdue")}
          >
            ⚠️ Overdue ({overdueCount})
          </button>
          <button
            type="button"
            className={`task-date-pill ${dateFilter === "custom" ? "active" : ""}`}
            onClick={() => setDateFilter(dateFilter === "custom" ? "all" : "custom")}
          >
            <Calendar size={12} /> Custom Range...
          </button>

          {dateFilter === "custom" && (
            <div className="task-custom-date-box">
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-slate)" }}>From:</span>
              <input
                type="date"
                className="task-custom-date-input"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
              />
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-slate)" }}>To:</span>
              <input
                type="date"
                className="task-custom-date-input"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
              />
              {(customFrom || customTo) && (
                <button
                  type="button"
                  onClick={() => { setCustomFrom(""); setCustomTo(""); }}
                  style={{ border: "none", background: "none", color: "#94a3b8", cursor: "pointer", display: "flex", alignItems: "center", padding: 2 }}
                  title="Clear custom dates"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="list-toolbar">
          <div className="view-toggle">
            <button className={view === "List" ? "active" : ""} onClick={() => setView("List")}>List</button>
            <button className={view === "Board" ? "active" : ""} onClick={() => setView("Board")}>Board</button>
          </div>
          <div className="search-field" style={{ maxWidth: 240, position: "relative" }}>
            <Search size={15} />
            <input
              placeholder="Filter tasks…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingRight: search ? 28 : undefined }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                title="Clear search"
                style={{
                  position: "absolute",
                  right: 8,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "#94a3b8",
                  cursor: "pointer",
                  display: "grid",
                  placeItems: "center",
                  padding: 2
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>
          <div className="filter-row" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {/* DATE FILTER DROPDOWN */}
            <label className={`filter-select ${dateFilter !== "all" ? "filter-active" : ""}`}>
              <CalendarDays size={15} color={dateFilter !== "all" ? "var(--app-teal)" : undefined} />
              <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value as any)}>
                <option value="all">All due dates</option>
                <option value="today">Today ({todayCount})</option>
                <option value="tomorrow">Tomorrow ({tomorrowCount})</option>
                <option value="this-week">This week ({thisWeekCount})</option>
                <option value="overdue">Overdue ({overdueCount})</option>
                <option value="custom">Custom range...</option>
              </select>
            </label>

            {/* STATUS & PRIORITY FILTER */}
            <label className={`filter-select ${filter !== "All" ? "filter-active" : ""}`}>
              <Filter size={15} color={filter !== "All" ? "var(--app-teal)" : undefined} />
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="All">All statuses & priorities</option>
                <option value="Critical">Critical only</option>
                <option value="Review">Review queue</option>
                <option value="Blocked">Blocked</option>
                <option value="Completed">Completed</option>
              </select>
            </label>

            {(filter !== "All" || dateFilter !== "all") && (
              <button
                type="button"
                className="filter-clear-pill-btn"
                onClick={() => { setFilter("All"); setDateFilter("all"); setCustomFrom(""); setCustomTo(""); }}
                title="Remove filters"
              >
                <X size={12} /> Clear filters
              </button>
            )}
            <button className="primary-button small" onClick={onNewTask}><Plus size={15} /> Add task</button>
          </div>
        </div>

        {/* ACTIVE FILTER INDICATOR & QUICK REMOVE BAR */}
        {(filter !== "All" || search.trim() !== "" || dateFilter !== "all") && (
          <div className="task-active-filters-bar">
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", flex: 1, minWidth: 0 }}>
              <span className="task-filter-indicator-tag">
                <Filter size={12} /> Active:
              </span>

              {dateFilter !== "all" && (
                <span className="task-active-chip date">
                  <Calendar size={12} />
                  <span>
                    Due: <strong>
                      {dateFilter === "today"
                        ? "Today"
                        : dateFilter === "tomorrow"
                        ? "Tomorrow"
                        : dateFilter === "this-week"
                        ? "This Week"
                        : dateFilter === "overdue"
                        ? "Overdue"
                        : `Custom (${customFrom || "Any"} → ${customTo || "Any"})`}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => { setDateFilter("all"); setCustomFrom(""); setCustomTo(""); }}
                    title="Remove date filter"
                    className="task-active-chip-remove"
                  >
                    <X size={12} />
                  </button>
                </span>
              )}

              {filter !== "All" && (
                <span className={`task-active-chip ${filter.toLowerCase()}`}>
                  <span>
                    Filter: <strong>{filter === "Critical" ? "Critical Priority" : filter === "Review" ? "Review Queue" : filter === "Blocked" ? "Blocked Status" : "Completed Tasks"}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setFilter("All")}
                    title="Remove this filter"
                    className="task-active-chip-remove"
                  >
                    <X size={12} />
                  </button>
                </span>
              )}

              {search.trim() !== "" && (
                <span className="task-active-chip search">
                  <span>
                    Contains: <strong>"{search}"</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    title="Clear search query"
                    className="task-active-chip-remove"
                  >
                    <X size={12} />
                  </button>
                </span>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
              <span style={{ fontSize: 12, color: "var(--app-muted)", fontWeight: 500 }}>
                Showing <strong>{filteredTasks.length}</strong> of {tasks.length} tasks
              </span>
              <button
                type="button"
                className="task-clear-all-link"
                onClick={() => { setFilter("All"); setSearch(""); setDateFilter("all"); setCustomFrom(""); setCustomTo(""); }}
                title="Clear all filters"
              >
                <RotateCcw size={12} /> Clear all filters
              </button>
            </div>
          </div>
        )}

        {view === "List" ? (
          <div>
            <div className="task-table-scroll">
              <div className="task-table-head">
                <span style={{ textAlign: "center" }}>Done</span>
                <span>Task & Details</span>
                <span>Connected Matter</span>
                <span>Due Date</span>
                <span>Priority</span>
                <span>Status</span>
                <span style={{ textAlign: "right" }}>Edit</span>
              </div>
              {filteredTasks.length === 0 ? (
                <div style={{ padding: "48px 24px", textAlign: "center", color: "var(--app-muted)" }}>
                  <div style={{ width: 44, height: 44, borderRadius: 10, background: "#f1f5f9", display: "grid", placeItems: "center", margin: "0 auto 12px", color: "var(--app-slate)" }}>
                    <Filter size={20} />
                  </div>
                  <strong style={{ display: "block", fontSize: 14, color: "var(--app-ink)", marginBottom: 4 }}>
                    No tasks match the active filter
                  </strong>
                  <p style={{ margin: "0 0 16px", fontSize: 12 }}>
                    Filtered by {filter !== "All" ? <strong>{filter}</strong> : ""}{filter !== "All" && search ? " and " : ""}{search ? <span>search "<strong>{search}</strong>"</span> : ""}.
                  </p>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => { setFilter("All"); setSearch(""); }}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, margin: "0 auto" }}
                  >
                    <RotateCcw size={13} /> Clear filter & show all {tasks.length} tasks
                  </button>
                </div>
              ) : (
                pagedTasks.map((t) => {
                  const isCompleted = t.status === "Completed";
                  const overdueInfo = getTaskOverdueInfo(t, todayStart);
                  const isUrgent = overdueInfo.isOverdue || (t.due || "").toLowerCase().includes("today") || (t.due || "").toLowerCase().includes("yesterday");
                  return (
                    <div className={`task-row-tabular ${overdueInfo.isOverdue ? "is-overdue" : ""}`} key={t.id}>
                      <div className="task-col-check" style={{ display: "flex", justifyContent: "center" }}>
                        <button
                          type="button"
                          className={`task-check-btn ${isCompleted ? "completed" : ""}`}
                          onClick={() => onUpdateTask(t.id, t, { status: isCompleted ? "In progress" : "Completed" })}
                          title={isCompleted ? "Mark incomplete" : "Mark completed"}
                        >
                          {isCompleted ? <CheckCircle2 size={18} color="var(--app-teal)" /> : <Circle size={18} />}
                        </button>
                      </div>

                      <button
                        type="button"
                        className="task-title-cell task-col-title"
                        onClick={() => onOpenTask(t.id)}
                        title="Click to view or edit task"
                      >
                        <strong style={{ textDecoration: isCompleted ? "line-through" : "none", opacity: isCompleted ? 0.6 : 1 }}>
                          {t.title}
                        </strong>
                        {t.dependsOn && t.dependsOn.length > 0 && (
                          <span className="task-dep-pill">
                            <Lock size={10} /> Waiting on {t.dependsOn.length} {t.dependsOn.length === 1 ? "prerequisite" : "prerequisites"}
                          </span>
                        )}
                      </button>

                      <div className="task-col-matter">
                        <span
                          className={`task-matter-pill ${t.matterId && onNavigateToMatter ? "clickable" : ""}`}
                          title={t.matterId && onNavigateToMatter ? `Open ${t.matter} 360 Workspace` : t.matter}
                          style={{ cursor: t.matterId && onNavigateToMatter ? "pointer" : "default" }}
                          onClick={() => {
                            if (t.matterId && onNavigateToMatter) onNavigateToMatter(t.matterId);
                          }}
                        >
                          <BriefcaseBusiness size={12} color="var(--app-teal)" style={{ flexShrink: 0 }} />
                          <span>{t.matter || "General Practice"}</span>
                        </span>
                      </div>

                      <div className="task-col-due">
                        {overdueInfo.isOverdue ? (
                          <div style={{ display: "flex", flexDirection: "column", gap: 3, alignItems: "flex-start" }}>
                            <span
                              className="task-due-pill overdue-danger"
                              title={`Court deadline passed. Overdue by ${overdueInfo.daysOverdue} ${overdueInfo.daysOverdue === 1 ? "day" : "days"} (Scheduled: ${t.due}).`}
                            >
                              <AlertTriangle size={12} />
                              <span>{overdueInfo.label}</span>
                            </span>
                            <small style={{ fontSize: 10, color: "#991b1b", fontWeight: 600, paddingLeft: 4 }}>
                              Due: {t.due}
                            </small>
                          </div>
                        ) : (
                          <span className={`task-due-pill ${isUrgent ? "urgent" : ""}`} title={`Due: ${t.due}`}>
                            <CalendarClock size={12} color={isUrgent ? "#dc2626" : "var(--app-slate)"} style={{ flexShrink: 0 }} />
                            <span>{t.due || "No deadline"}</span>
                          </span>
                        )}
                      </div>

                      <div className="task-col-priority">
                        <span className={`priority-pill ${t.priority.toLowerCase()}`}>
                          {t.priority}
                        </span>
                      </div>

                      <div className="task-col-status">
                        <span className={`task-state-pill ${isCompleted ? "teal" : t.status === "Blocked" ? "coral" : t.status === "Review" ? "indigo" : t.status === "In progress" ? "amber" : "slate"}`}>
                          <span className="task-state-dot" />
                          <span>{t.status}</span>
                        </span>
                      </div>

                      <div className="task-col-actions" style={{ textAlign: "right" }}>
                        <button type="button" className="task-action-btn" onClick={() => onOpenTask(t.id)} title="View / Edit task">
                          <Edit2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <PaginationBar
              currentPage={currentTaskPage}
              totalPages={totalTaskPages}
              totalItems={filteredTasks.length}
              pageSize={taskPageSize}
              onPageChange={setTaskPage}
              onPageSizeChange={setTaskPageSize}
              itemName="tasks"
            />
          </div>
        ) : (
          <div className="task-board-scroll">
            <div className="task-board-columns">
              {(["Planned", "In progress", "Review", "Completed"] as Task["status"][]).map((col) => (
                <div key={col} style={{ background: "var(--app-canvas)", borderRadius: 8, padding: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, fontSize: 11, fontWeight: 700 }}>
                    <span>{col}</span>
                    <span className="status-chip slate" style={{ fontSize: 9 }}>{tasks.filter((t) => t.status === col).length}</span>
                  </div>
                  <div style={{ display: "grid", gap: 8 }}>
                    {tasks.filter((t) => t.status === col).map((t) => {
                      const overdueInfo = getTaskOverdueInfo(t, todayStart);
                      return (
                        <div
                          key={t.id}
                          onClick={() => onOpenTask(t.id)}
                          className={`task-board-card ${overdueInfo.isOverdue ? "is-overdue" : ""}`}
                          style={{
                            background: overdueInfo.isOverdue ? "#fffcfc" : "white",
                            padding: 10,
                            borderRadius: 6,
                            border: overdueInfo.isOverdue ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                            borderLeft: overdueInfo.isOverdue ? "4px solid #dc2626" : "1px solid var(--app-border)",
                            cursor: "pointer",
                            boxShadow: overdueInfo.isOverdue ? "0 2px 8px rgba(220, 38, 38, 0.14)" : "0 1px 2px rgba(0,0,0,0.03)"
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6 }}>
                            <strong style={{ fontSize: 11, display: "block", color: overdueInfo.isOverdue ? "#7f1d1d" : "var(--app-ink)", lineHeight: 1.35 }}>
                              {t.title}
                            </strong>
                            <span className={`priority-pill ${t.priority.toLowerCase()}`} style={{ fontSize: 8, padding: "1px 5px", flexShrink: 0 }}>
                              {t.priority}
                            </span>
                          </div>
                          <small style={{ color: "var(--app-muted)", fontSize: 9, display: "block", marginTop: 3 }}>{t.matter}</small>
                          {overdueInfo.isOverdue ? (
                            <div
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                background: "#fee2e2",
                                border: "1px solid #f87171",
                                color: "#991b1b",
                                fontSize: 9.5,
                                fontWeight: 700,
                                padding: "2px 6px",
                                borderRadius: 4,
                                marginTop: 6
                              }}
                              title={`Task is overdue by ${overdueInfo.daysOverdue} days (Due: ${t.due})`}
                            >
                              <AlertTriangle size={11} color="#dc2626" />
                              <span>{overdueInfo.label}</span>
                            </div>
                          ) : t.due ? (
                            <small style={{ color: "var(--app-slate)", fontSize: 9, display: "block", marginTop: 4 }}>
                              Due: {t.due}
                            </small>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
