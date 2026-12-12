import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  BriefcaseBusiness,
  Calendar,
  Check,
  Clock,
  FileText,
  Gavel,
  MapPin,
  Sparkles,
  Users,
  X
} from "lucide-react";
import type { ApiMatter } from "../../lib/api";
import { SearchableSelect, type SearchableOption } from "../common";

export type EventKindOption = "office_visit" | "focus_block" | "hearing";

export interface CreateEventDraft {
  title: string;
  kind: EventKindOption;
  matterId?: string;
  date: string;
  startTime: string;
  endTime: string;
  venueName?: string;
  detail?: string;
  attendeeId?: string;
  status: "Confirmed" | "Tentative";
}

export function CreateEventModal({
  matters = [],
  teamMembers = [],
  defaultDate,
  defaultKind = "office_visit",
  defaultMatterId,
  onClose,
  onSave
}: {
  matters: ApiMatter[];
  teamMembers?: Array<{ id: string; full_name: string; role: string; initials: string; roleLabel: string }>;
  defaultDate?: Date;
  defaultKind?: EventKindOption;
  defaultMatterId?: string;
  onClose: () => void;
  onSave: (draft: CreateEventDraft) => Promise<void> | void;
}) {
  const [kind, setKind] = useState<EventKindOption>(defaultKind);
  const [title, setTitle] = useState("");
  const [matterId, setMatterId] = useState(defaultMatterId || "");
  const [status, setStatus] = useState<"Confirmed" | "Tentative">("Confirmed");
  const [venueName, setVenueName] = useState(() => {
    if (defaultKind === "focus_block") return "Chamber Library";
    if (defaultKind === "office_visit") return "Chamber No. 14";
    return "Court Hall";
  });
  const [detail, setDetail] = useState("");
  const [attendeeId, setAttendeeId] = useState(() => teamMembers[0]?.id || "u-1");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initial date formatting (YYYY-MM-DD)
  const [date, setDate] = useState(() => {
    const d = defaultDate || new Date(2026, 10, 23);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  });

  const [startTime, setStartTime] = useState("14:00");
  const [endTime, setEndTime] = useState("15:30");

  const matterOptions = useMemo<SearchableOption[]>(
    () => [
      { value: "", label: "Chamber Internal / General (Unlinked to specific case)" },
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

  const selectedMatter = matters.find((m) => m.id === matterId);

  // Set default venue & title recommendation on kind change
  const handleKindSelect = (newKind: EventKindOption) => {
    setKind(newKind);
    if (newKind === "focus_block" && (!venueName || venueName.includes("Court") || venueName.includes("No. 14"))) {
      setVenueName("Chamber Library");
    } else if (newKind === "office_visit" && (!venueName || venueName.includes("Court") || venueName.includes("Library"))) {
      setVenueName("Chamber No. 14");
    } else if (newKind === "hearing" && (!venueName || venueName.includes("Chamber"))) {
      setVenueName(selectedMatter?.court_forum || "District & Sessions Court Pune");
    }
  };

  const setDuration = (hours: number) => {
    const [hStr, mStr] = startTime.split(":");
    const startHour = parseInt(hStr, 10) || 10;
    const startMin = parseInt(mStr, 10) || 0;
    const endMinutesTotal = startHour * 60 + startMin + Math.round(hours * 60);
    const newEndHour = Math.min(23, Math.floor(endMinutesTotal / 60));
    const newEndMin = endMinutesTotal % 60;
    setEndTime(`${String(newEndHour).padStart(2, "0")}:${String(newEndMin).padStart(2, "0")}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter a title for this calendar event.");
      return;
    }

    if (startTime >= endTime) {
      setError("End time must be after start time.");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onSave({
        title: title.trim(),
        kind,
        matterId: matterId || undefined,
        date,
        startTime,
        endTime,
        venueName: venueName.trim() || undefined,
        detail: detail.trim() || undefined,
        attendeeId,
        status
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to schedule calendar event. Please verify times.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const kindTone = kind === "hearing" ? "var(--app-coral)" : kind === "office_visit" ? "var(--app-teal)" : "var(--app-indigo)";

  return (
    <div
      className="modal-layer active"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-event-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.45)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1050,
        padding: "16px"
      }}
    >
      <div
        className="modal-shell"
        style={{
          width: "100%",
          maxWidth: 620,
          background: "white",
          borderRadius: 12,
          boxShadow: "0 24px 48px -12px rgba(0, 0, 0, 0.25)",
          display: "flex",
          flexDirection: "column",
          maxHeight: "92vh",
          overflow: "hidden"
        }}
      >
        {/* Modal Header */}
        <div
          className="modal-header"
          style={{
            padding: "18px 22px",
            borderBottom: "1px solid var(--app-border, #e2e8f0)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#fafbfc"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: kind === "hearing" ? "var(--app-coral-soft, #fee2e2)" : kind === "office_visit" ? "var(--app-teal-soft, #f0fdfa)" : "#e0e7ff",
                color: kindTone,
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              {kind === "hearing" ? <Gavel size={20} /> : kind === "office_visit" ? <Users size={20} /> : <FileText size={20} />}
            </div>
            <div>
              <h2 id="create-event-modal-title" style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--app-ink, #0f172a)" }}>
                Schedule Calendar Event
              </h2>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--app-muted, #64748b)" }}>
                Book client office visits, protected drafting focus blocks, or judicial hearings
              </p>
            </div>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close dialog"
            style={{ border: 0, background: "transparent", cursor: "pointer", color: "var(--app-muted)" }}
          >
            <X size={19} />
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", overflow: "hidden", flex: 1 }}>
          <div style={{ padding: "20px 22px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
            {error && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: 8,
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  fontSize: 12.5,
                  display: "flex",
                  alignItems: "center",
                  gap: 8
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            {/* Event Kind Switcher */}
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--app-slate)", marginBottom: 7 }}>
                EVENT CLASSIFICATION
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => handleKindSelect("office_visit")}
                  style={{
                    padding: "10px 8px",
                    borderRadius: 8,
                    border: kind === "office_visit" ? "2px solid var(--app-teal)" : "1px solid var(--app-border)",
                    background: kind === "office_visit" ? "var(--app-teal-soft)" : "white",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                    transition: "all 0.12s ease"
                  }}
                >
                  <Users size={17} style={{ color: kind === "office_visit" ? "var(--app-teal)" : "var(--app-muted)" }} />
                  <strong style={{ fontSize: 12, color: kind === "office_visit" ? "var(--app-teal)" : "var(--app-ink)" }}>
                    Office Visit
                  </strong>
                  <span style={{ fontSize: 9.5, color: "var(--app-muted)", textAlign: "center" }}>
                    Client consultation & strategy
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleKindSelect("focus_block")}
                  style={{
                    padding: "10px 8px",
                    borderRadius: 8,
                    border: kind === "focus_block" ? "2px solid var(--app-indigo)" : "1px solid var(--app-border)",
                    background: kind === "focus_block" ? "#e0e7ff" : "white",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                    transition: "all 0.12s ease"
                  }}
                >
                  <FileText size={17} style={{ color: kind === "focus_block" ? "var(--app-indigo)" : "var(--app-muted)" }} />
                  <strong style={{ fontSize: 12, color: kind === "focus_block" ? "var(--app-indigo)" : "var(--app-ink)" }}>
                    Focus Block
                  </strong>
                  <span style={{ fontSize: 9.5, color: "var(--app-muted)", textAlign: "center" }}>
                    Drafting & case research
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleKindSelect("hearing")}
                  style={{
                    padding: "10px 8px",
                    borderRadius: 8,
                    border: kind === "hearing" ? "2px solid var(--app-coral)" : "1px solid var(--app-border)",
                    background: kind === "hearing" ? "var(--app-coral-soft)" : "white",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                    transition: "all 0.12s ease"
                  }}
                >
                  <Gavel size={17} style={{ color: kind === "hearing" ? "var(--app-coral)" : "var(--app-muted)" }} />
                  <strong style={{ fontSize: 12, color: kind === "hearing" ? "var(--app-coral)" : "var(--app-ink)" }}>
                    Court Hearing
                  </strong>
                  <span style={{ fontSize: 9.5, color: "var(--app-muted)", textAlign: "center" }}>
                    Judicial cause list appearance
                  </span>
                </button>
              </div>
            </div>

            {/* Event Title */}
            <div>
              <label htmlFor="event-title" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--app-slate)", marginBottom: 5 }}>
                EVENT TITLE <span style={{ color: "var(--app-coral)" }}>*</span>
              </label>
              <input
                id="event-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  kind === "focus_block"
                    ? "e.g. Drafting Focus Block · Written Say to Prosecution Objection"
                    : kind === "office_visit"
                    ? "e.g. Client Strategy Conference · Injunction Say Review"
                    : "e.g. Regular Bail Arguments on Parity & Police Say"
                }
                style={{
                  width: "100%",
                  height: 38,
                  padding: "0 12px",
                  borderRadius: 8,
                  border: "1px solid var(--app-border)",
                  fontSize: 13,
                  outline: "none",
                  boxSizing: "border-box"
                }}
                required
                autoFocus
              />
            </div>

            {/* Connected Matter */}
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--app-slate)", marginBottom: 5 }}>
                CONNECTED MATTER
              </label>
              <SearchableSelect
                options={matterOptions}
                value={matterId}
                onChange={(val) => setMatterId(val)}
                placeholder="Select matter or leave unlinked for chamber internal..."
              />
            </div>

            {/* Date and Time Row */}
            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 10 }}>
              <div>
                <label htmlFor="event-date" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--app-slate)", marginBottom: 5 }}>
                  DATE <span style={{ color: "var(--app-coral)" }}>*</span>
                </label>
                <input
                  id="event-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  style={{
                    width: "100%",
                    height: 38,
                    padding: "0 10px",
                    borderRadius: 8,
                    border: "1px solid var(--app-border)",
                    fontSize: 12.5,
                    boxSizing: "border-box"
                  }}
                  required
                />
              </div>

              <div>
                <label htmlFor="start-time" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--app-slate)", marginBottom: 5 }}>
                  START TIME <span style={{ color: "var(--app-coral)" }}>*</span>
                </label>
                <input
                  id="start-time"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  style={{
                    width: "100%",
                    height: 38,
                    padding: "0 10px",
                    borderRadius: 8,
                    border: "1px solid var(--app-border)",
                    fontSize: 12.5,
                    boxSizing: "border-box"
                  }}
                  required
                />
              </div>

              <div>
                <label htmlFor="end-time" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--app-slate)", marginBottom: 5 }}>
                  END TIME <span style={{ color: "var(--app-coral)" }}>*</span>
                </label>
                <input
                  id="end-time"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  style={{
                    width: "100%",
                    height: 38,
                    padding: "0 10px",
                    borderRadius: 8,
                    border: "1px solid var(--app-border)",
                    fontSize: 12.5,
                    boxSizing: "border-box"
                  }}
                  required
                />
              </div>
            </div>

            {/* Quick Duration Chips */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: -6 }}>
              <span style={{ fontSize: 10.5, color: "var(--app-muted)", fontWeight: 600 }}>Quick duration:</span>
              <button
                type="button"
                onClick={() => setDuration(0.5)}
                style={{ background: "#f1f5f9", border: 0, borderRadius: 4, padding: "2px 8px", fontSize: 10.5, cursor: "pointer", color: "var(--app-slate)" }}
              >
                30m
              </button>
              <button
                type="button"
                onClick={() => setDuration(1)}
                style={{ background: "#f1f5f9", border: 0, borderRadius: 4, padding: "2px 8px", fontSize: 10.5, cursor: "pointer", color: "var(--app-slate)" }}
              >
                1 hr
              </button>
              <button
                type="button"
                onClick={() => setDuration(1.5)}
                style={{ background: "#f1f5f9", border: 0, borderRadius: 4, padding: "2px 8px", fontSize: 10.5, cursor: "pointer", color: "var(--app-slate)" }}
              >
                1.5 hrs
              </button>
              <button
                type="button"
                onClick={() => setDuration(2)}
                style={{ background: "#f1f5f9", border: 0, borderRadius: 4, padding: "2px 8px", fontSize: 10.5, cursor: "pointer", color: "var(--app-slate)" }}
              >
                2 hrs
              </button>
            </div>

            {/* Chamber Room / Venue & Assigned Advocate Row */}
            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 10 }}>
              <div>
                <label htmlFor="venue-name" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--app-slate)", marginBottom: 5 }}>
                  VENUE / CHAMBER ROOM
                </label>
                <input
                  id="venue-name"
                  type="text"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  placeholder="e.g. Chamber No. 14, Library, Court Hall 7"
                  style={{
                    width: "100%",
                    height: 38,
                    padding: "0 10px",
                    borderRadius: 8,
                    border: "1px solid var(--app-border)",
                    fontSize: 12.5,
                    boxSizing: "border-box"
                  }}
                />
              </div>

              <div>
                <label htmlFor="assigned-attendee" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--app-slate)", marginBottom: 5 }}>
                  ASSIGNED ADVOCATE
                </label>
                <select
                  id="assigned-attendee"
                  value={attendeeId}
                  onChange={(e) => setAttendeeId(e.target.value)}
                  style={{
                    width: "100%",
                    height: 38,
                    padding: "0 10px",
                    borderRadius: 8,
                    border: "1px solid var(--app-border)",
                    fontSize: 12.5,
                    background: "white",
                    boxSizing: "border-box"
                  }}
                >
                  {teamMembers.length > 0 ? (
                    teamMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.full_name} ({m.roleLabel})
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="u-1">Mangesh Kokane (Managing Advocate)</option>
                      <option value="u-2">Chamber Counsel (Associate)</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {/* Details / Agenda / Preparation Notes */}
            <div>
              <label htmlFor="event-detail" style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--app-slate)", marginBottom: 5 }}>
                DETAIL & PREPARATION NOTES
              </label>
              <textarea
                id="event-detail"
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                placeholder={
                  kind === "focus_block"
                    ? "Cite authorities, draft written say, reconcile 30-year search title, or prepare cross-examination..."
                    : "Client consultation agenda, Exhibit 5 review, discussion questions..."
                }
                rows={3}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid var(--app-border)",
                  fontSize: 12.5,
                  resize: "vertical",
                  boxSizing: "border-box"
                }}
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div
            className="modal-footer"
            style={{
              padding: "14px 22px",
              borderTop: "1px solid var(--app-border, #e2e8f0)",
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: 10,
              background: "#fafbfc"
            }}
          >
            <button
              type="button"
              className="ghost-button"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              disabled={isSubmitting}
              style={{
                background: kindTone,
                borderColor: kindTone
              }}
            >
              <Check size={16} />
              {isSubmitting ? "Scheduling..." : "Schedule Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
