import React from "react";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckSquare,
  FileText,
  Gavel,
  Mail,
  MapPin,
  MessageCircle,
  Users,
  X
} from "lucide-react";
import type { ApiClient, ApiMatter } from "../../lib/api";
import type { CalendarEventRecord, Task } from "../../types";
import { safeParseDate } from "../../utils/formatters";

// Helper to detect if court/forum is duplicated in event detail
function isForumDuplicate(forum?: string, detail?: string): boolean {
  if (!forum || !detail) return false;
  const fWords = forum
    .toLowerCase()
    .replace(/[^a-z0-9]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4);
  const dLower = detail.toLowerCase();
  const matches = fWords.filter((w) => dLower.includes(w));
  return matches.length >= 2;
}

export function CalendarEventModal({
  event,
  matters = [],
  clients = [],
  tasks = [],
  teamMembers,
  onClose,
  onOpenMatter,
  onOpenClient,
  onOpenTask,
  onRecordHearing
}: {
  event: CalendarEventRecord;
  matters?: ApiMatter[];
  clients?: ApiClient[];
  tasks?: Task[];
  teamMembers?: Array<{ id: string; full_name: string; role: string; initials: string; roleLabel: string }>;
  onClose: () => void;
  onOpenMatter: (nameOrId: string) => void;
  onOpenClient?: (clientId: string) => void;
  onOpenTask?: (taskId: string) => void;
  onRecordHearing?: (matterId?: string, proceedingId?: string) => void;
}) {
  const isTask = event.kind === "Task" || !!event.taskId;
  const linkedTask = tasks.find(
    (t) => t.id === event.taskId || t.title.toLowerCase().trim() === event.title.replace(/^\[Task\]\s*/i, "").toLowerCase().trim()
  );
  const linkedMatter = matters.find((m) =>
    (event.matterId && m.id === event.matterId) ||
    (event.matter && m.title.toLowerCase().trim() === event.matter.toLowerCase().trim())
  );

  const linkedClient = clients.find((c) =>
    (linkedMatter && c.id === linkedMatter.client_id) ||
    (event.client && c.name.toLowerCase().trim() === event.client.toLowerCase().trim())
  );

  const assignedAttendees = (event.attendeeIds && event.attendeeIds.length > 0 ? event.attendeeIds : ["u-1"]).map((id) => {
    const member = teamMembers?.find((m) => m.id === id);
    if (member) {
      return {
        id: member.id,
        name: member.full_name,
        role: member.roleLabel
      };
    }
    return {
      id,
      name: "Adv. Mangesh Kokane",
      role: "Managing Advocate"
    };
  });

  const parsedStart = safeParseDate(event.startsAt);
  const parsedEnd = safeParseDate(event.endsAt);
  const formattedDate = parsedStart
    ? parsedStart.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
    : event.day;

  const durationMinutes = parsedStart && parsedEnd
    ? Math.round((parsedEnd.getTime() - parsedStart.getTime()) / 60000)
    : 60;
  const durationText = durationMinutes >= 60
    ? `${Math.floor(durationMinutes / 60)}h${durationMinutes % 60 > 0 ? ` ${durationMinutes % 60}m` : ""}`
    : `${durationMinutes}m`;

  const isHearing = event.kind === "Hearing";
  const isOffice = event.kind === "Office visit";

  const toneColor = event.tone === "coral" ? "var(--app-coral)" : event.tone === "teal" ? "var(--app-teal)" : event.tone === "gold" ? "#d97706" : "var(--app-indigo)";
  const toneBg = event.tone === "coral" ? "var(--app-coral-soft)" : event.tone === "teal" ? "var(--app-teal-soft)" : event.tone === "gold" ? "#fef3c7" : "#e0e7ff";

  // Forum and venue deduplication
  const forumText = linkedMatter?.court_forum?.trim();
  const detailText = event.detail?.trim();
  const isDuplicate = isForumDuplicate(forumText, detailText);
  const venueDisplay = detailText || forumText || "Chamber Office / Judicial Venue";
  const authorityDisplay = !isDuplicate && forumText && detailText ? forumText : null;

  return (
    <div className="modal-layer" style={{ zIndex: 140 }}>
      <div className="drawer-scrim" onClick={onClose} style={{ zIndex: 141 }} />
      <div
        className="modal-form-card calendar-brief-card"
        style={{
          width: "min(520px, 94vw)",
          maxHeight: "92vh",
          overflow: "hidden",
          zIndex: 142,
          padding: 0,
          borderRadius: 14,
          background: "white",
          boxShadow: "0 25px 70px rgba(16, 34, 55, 0.28)",
          display: "flex",
          flexDirection: "column"
        }}
      >
        {/* Compact Header */}
        <div
          style={{
            padding: "14px 18px",
            borderBottom: "1px solid var(--app-border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            background: "#fafbfc",
            borderTopLeftRadius: 14,
            borderTopRightRadius: 14
          }}
        >
          <div style={{ display: "flex", gap: 10, alignItems: "center", minWidth: 0 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: toneBg,
                color: toneColor,
                display: "grid",
                placeItems: "center",
                flexShrink: 0
              }}
            >
              {isHearing ? <Gavel size={18} /> : isOffice ? <Users size={18} /> : isTask ? <CheckSquare size={18} /> : <FileText size={18} />}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                <span className="eyebrow" style={{ color: toneColor, fontWeight: 700, fontSize: 10 }}>
                  {isTask ? "CHAMBER TASK" : `${event.kind.toUpperCase()} BRIEF`}
                </span>
                <span className={`status-chip small ${event.status === "Confirmed" ? "teal" : event.status === "Tentative" ? "amber" : "slate"}`} style={{ fontSize: 10, padding: "1px 6px" }}>
                  {linkedTask?.status || event.status}
                </span>
                {linkedTask?.priority && (
                  <span className={`status-chip small ${linkedTask.priority === "Critical" ? "coral" : linkedTask.priority === "High" ? "amber" : "teal"}`} style={{ fontSize: 10, padding: "1px 6px" }}>
                    {linkedTask.priority}
                  </span>
                )}
              </div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 15,
                  fontWeight: 700,
                  color: "var(--app-ink)",
                  lineHeight: 1.3,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap"
                }}
                title={event.title}
              >
                {event.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            title="Close brief"
            style={{ width: 28, height: 28, borderRadius: 6, flexShrink: 0 }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Compact Body Content */}
        <div style={{ padding: "14px 18px", display: "grid", gap: 10 }}>
          {/* Schedule & Venue Strip */}
          <div
            className="calendar-modal-schedule-strip"
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 10,
              background: "#f4f8f8",
              padding: "9px 12px",
              borderRadius: 8,
              border: "1px solid #d4e7e6"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
              <CalendarDays size={14} style={{ color: "var(--app-teal)", flexShrink: 0 }} />
              <div style={{ minWidth: 0, lineHeight: 1.25 }}>
                <strong style={{ fontSize: 12, color: "var(--app-ink)", display: "block" }}>{formattedDate}</strong>
                <span style={{ fontSize: 11, color: "var(--app-teal)", fontWeight: 600 }}>
                  {event.time} {durationText ? `(${durationText})` : ""}
                </span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
              <MapPin size={14} style={{ color: "var(--app-coral)", flexShrink: 0 }} />
              <div style={{ minWidth: 0, lineHeight: 1.25 }}>
                <strong
                  style={{
                    fontSize: 12,
                    color: "var(--app-ink)",
                    display: "block",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }}
                  title={venueDisplay}
                >
                  {venueDisplay}
                </strong>
                {authorityDisplay && (
                  <span style={{ fontSize: 10, color: "var(--app-slate)", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {authorityDisplay}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Consolidated Legal Matter & Client Card */}
          <div
            style={{
              background: "var(--app-canvas)",
              border: "1px solid var(--app-border)",
              borderRadius: 8,
              padding: "10px 12px",
              display: "grid",
              gap: 8
            }}
          >
            {/* Matter Row */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <BriefcaseBusiness size={13} style={{ color: "var(--app-teal)", flexShrink: 0 }} />
                  <strong style={{ fontSize: 13, color: "var(--app-ink)", fontWeight: 700 }}>
                    {linkedMatter?.title || event.matter}
                  </strong>
                  {linkedMatter?.practice_area && (
                    <span style={{ fontSize: 11, color: "var(--app-slate)" }}>· {linkedMatter.practice_area}</span>
                  )}
                </div>
                {linkedMatter?.case_number && (
                  <span style={{ fontSize: 11, fontFamily: "monospace", color: "var(--app-slate)", marginTop: 2, display: "inline-block" }}>
                    {linkedMatter.case_number}
                  </span>
                )}
              </div>
              {linkedMatter?.current_stage ? (
                <span className="status-chip small teal" style={{ flexShrink: 0, fontSize: 10 }}>
                  Stage: {linkedMatter.current_stage}
                </span>
              ) : linkedMatter?.status ? (
                <span className="status-chip small teal" style={{ flexShrink: 0, fontSize: 10 }}>
                  {linkedMatter.status}
                </span>
              ) : null}
            </div>

            {/* Client Row */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px dashed var(--app-border)", paddingTop: 7, gap: 8, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
                <span className="client-avatar compact teal" style={{ width: 22, height: 22, fontSize: 9 }}>
                  {(linkedClient?.name || event.client || "CL").slice(0, 2).toUpperCase()}
                </span>
                <div style={{ minWidth: 0 }}>
                  {linkedClient && onOpenClient ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenClient(linkedClient.id);
                      }}
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        color: "var(--app-teal)",
                        fontWeight: 600,
                        fontSize: 12,
                        cursor: "pointer",
                        textAlign: "left",
                        textDecoration: "underline"
                      }}
                      title="Open client profile"
                    >
                      {linkedClient.name}
                    </button>
                  ) : (
                    <span style={{ fontSize: 12, fontWeight: 600, color: "var(--app-ink)" }}>
                      {linkedClient?.name || event.client || "Client"}
                    </span>
                  )}
                  <span style={{ fontSize: 11, color: "var(--app-slate)", marginLeft: 6 }}>
                    {linkedClient?.phone || ""} {linkedClient?.city ? `· ${linkedClient.city}` : ""}
                  </span>
                </div>
              </div>

              {/* Quick Communication links */}
              <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                {linkedClient?.phone && (
                  <a
                    href={`https://wa.me/${linkedClient.phone.replace(/\D/g, "").length === 10 ? `91${linkedClient.phone.replace(/\D/g, "")}` : linkedClient.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Reminder regarding court hearing / appointment: ${event.title} (${event.time}) - Kokane Associates`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: "#16a34a",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 3,
                      fontSize: 10,
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      padding: "2px 6px",
                      borderRadius: 4,
                      textDecoration: "none",
                      fontWeight: 600
                    }}
                    title="Send WhatsApp reminder"
                  >
                    <MessageCircle size={10} /> WhatsApp
                  </a>
                )}
                {linkedClient?.email && (
                  <a
                    href={`mailto:${linkedClient.email}?subject=${encodeURIComponent(`Court Hearing Reminder: ${event.title} - Kokane Associates`)}`}
                    style={{
                      color: "var(--app-indigo)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 3,
                      fontSize: 10,
                      background: "#eef2ff",
                      border: "1px solid #c7d2fe",
                      padding: "2px 6px",
                      borderRadius: 4,
                      textDecoration: "none",
                      fontWeight: 600
                    }}
                    title="Send Email reminder"
                  >
                    <Mail size={10} /> Email
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Assigned Advocate & Member */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 10px",
              background: "#f8fafb",
              border: "1px solid var(--app-border)",
              borderRadius: 6,
              fontSize: 11
            }}
          >
            <Users size={12} style={{ color: "var(--app-teal)", flexShrink: 0 }} />
            <span style={{ color: "var(--app-slate)", fontWeight: 600 }}>Counsel:</span>
            {assignedAttendees.map((att) => (
              <span key={att.id} style={{ color: "var(--app-ink)", fontWeight: 600 }}>
                {att.name} <span style={{ color: "var(--app-muted)", fontWeight: 400 }}>({att.role})</span>
              </span>
            ))}
          </div>
        </div>

        {/* Compact Footer Actions */}
        <div
          className="calendar-modal-footer"
          style={{
            padding: "10px 18px",
            borderTop: "1px solid var(--app-border)",
            background: "#fafbfc",
            borderBottomLeftRadius: 14,
            borderBottomRightRadius: 14,
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 8
          }}
        >
          {isHearing && onRecordHearing && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                onClose();
                onRecordHearing(linkedMatter?.id || event.matterId, event.proceedingId);
              }}
              style={{
                height: 34,
                padding: "0 12px",
                fontSize: 12,
                borderRadius: 6,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                color: "var(--app-coral)",
                borderColor: "rgba(239, 68, 68, 0.3)",
                fontWeight: 600
              }}
            >
              <Gavel size={13} /> Record Outcome
            </button>
          )}

          {isTask && (event.taskId || linkedTask?.id) && onOpenTask && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                onClose();
                onOpenTask((event.taskId || linkedTask?.id)!);
              }}
              style={{
                height: 34,
                padding: "0 12px",
                fontSize: 12,
                borderRadius: 6,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                color: "var(--app-indigo)",
                borderColor: "rgba(99, 102, 241, 0.3)",
                fontWeight: 600
              }}
            >
              <CheckSquare size={13} /> View Task Details
            </button>
          )}

          <button
            type="button"
            className="primary-button"
            onClick={() => {
              onClose();
              onOpenMatter(linkedMatter?.id || event.matterId || event.matter);
            }}
            style={{
              height: 34,
              padding: "0 14px",
              fontSize: 12,
              borderRadius: 6,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontWeight: 600
            }}
          >
            Open Matter 360 <ArrowUpRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
