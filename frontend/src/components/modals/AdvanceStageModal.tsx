import React, { useState } from "react";
import { AlertCircle, ArrowRight, Calendar, Check, CheckSquare, FileText, Scale, Sparkles, X } from "lucide-react";
import type { ApiMatter, ApiUser } from "../../lib/api";
import { getStageDetails } from "../../constants/stageRequirements";

export interface StageAdvancePayload {
  stage: string;
  case_number?: string;
  next_date?: string;
  next_action?: string;
  court_forum?: string;
  case_details?: string;
  notes?: string;
}

export function AdvanceStageModal({
  isOpen,
  matter,
  currentStage,
  targetStage,
  user,
  onClose,
  onConfirm
}: {
  isOpen: boolean;
  matter: ApiMatter;
  currentStage: string;
  targetStage: string;
  user?: ApiUser | null;
  onClose: () => void;
  onConfirm: (payload: StageAdvancePayload) => Promise<void> | void;
}) {
  if (!isOpen) return null;

  // Parse existing case details
  let caseDetails: Record<string, any> = {};
  try {
    if (matter.case_details) {
      caseDetails = typeof matter.case_details === "string" ? JSON.parse(matter.case_details) : matter.case_details;
    }
  } catch {
    caseDetails = {};
  }

  const stageProgress = caseDetails.stage_progress || {};
  const currentStageCompleted: string[] = stageProgress[currentStage]?.completed || [];

  const currentInfo = getStageDetails(matter.practice_area, currentStage);
  const targetInfo = getStageDetails(matter.practice_area, targetStage);

  // Form states
  const [caseNumber, setCaseNumber] = useState(matter.case_number || "");
  const [nextDate, setNextDate] = useState(matter.next_date || "");
  const [nextAction, setNextAction] = useState(matter.next_action || "");
  const [courtForum, setCourtForum] = useState(matter.court_forum || "");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedList, setCompletedList] = useState<string[]>(currentStageCompleted);

  const toggleDeliverable = (item: string) => {
    setCompletedList((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const handleAdvance = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      // 1. Prepare stage progress for current stage
      const updatedStageProgress = {
        ...stageProgress,
        [currentStage]: {
          completed: completedList,
          completed_at: new Date().toISOString(),
          notes: notes.trim()
        }
      };

      // 2. Prepare stage history log entry
      const existingHistory: any[] = Array.isArray(caseDetails.stage_history) ? caseDetails.stage_history : [];
      const historyEntry = {
        from_stage: currentStage,
        to_stage: targetStage,
        completed_at: new Date().toISOString(),
        advocate: user?.full_name || "Adv. Mangesh Kokane",
        verified_deliverables: completedList,
        total_deliverables_count: currentInfo.requirements.length,
        notes: notes.trim(),
        case_number_assigned: caseNumber.trim() !== (matter.case_number || "") ? caseNumber.trim() : undefined,
        next_date: nextDate || undefined,
        next_action: nextAction.trim() || undefined
      };

      const updatedCaseDetails = {
        ...caseDetails,
        stage_progress: updatedStageProgress,
        stage_history: [historyEntry, ...existingHistory]
      };

      await onConfirm({
        stage: targetStage,
        case_number: caseNumber.trim() || matter.case_number || undefined,
        next_date: nextDate || matter.next_date || undefined,
        next_action: nextAction.trim() || matter.next_action || undefined,
        court_forum: courtForum.trim() || matter.court_forum || undefined,
        case_details: JSON.stringify(updatedCaseDetails),
        notes: notes.trim()
      });
      onClose();
    } catch {
      // error handled in caller
    } finally {
      setIsSubmitting(false);
    }
  };

  const completionPct = Math.round((completedList.length / (currentInfo.requirements.length || 1)) * 100);

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        className="modal-card advance-stage-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 640,
          width: "94%",
          maxHeight: "90vh",
          overflowY: "auto",
          borderRadius: 12,
          padding: 0
        }}
      >
        {/* Modal Header */}
        <div style={{
          padding: "16px 22px",
          borderBottom: "1px solid var(--app-border)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "#f8fbfb"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              background: "var(--app-teal-soft)",
              color: "var(--app-teal)",
              display: "grid",
              placeItems: "center"
            }}>
              <Scale size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--app-ink)" }}>
                Advance Case Lifecycle Stage
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: 11.5, color: "var(--app-muted)" }}>
                {matter.title} · {matter.practice_area}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            style={{ width: 28, height: 28 }}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleAdvance}>
          <div style={{ padding: "18px 22px", display: "grid", gap: 16 }}>
            {/* Visual Stage Transition Indicator */}
            <div style={{
              background: "linear-gradient(135deg, #f0fdfa 0%, #ecfdf5 100%)",
              border: "1px solid #99f6e4",
              borderRadius: 8,
              padding: "12px 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap"
            }}>
              <div style={{ flex: 1, minWidth: 160 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: "#047857", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  Current Completed Stage
                </span>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#065f46", marginTop: 2 }}>
                  {currentStage}
                </div>
                <div style={{ fontSize: 10.5, color: "#047857", marginTop: 1 }}>
                  {currentInfo.rule}
                </div>
              </div>

              <div style={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: "white",
                border: "1px solid #5eead4",
                display: "grid",
                placeItems: "center",
                color: "var(--app-teal)",
                flexShrink: 0
              }}>
                <ArrowRight size={16} />
              </div>

              <div style={{ flex: 1, minWidth: 160 }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: "var(--app-teal)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  New Active Stage
                </span>
                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--app-ink)", marginTop: 2 }}>
                  {targetStage}
                </div>
                <div style={{ fontSize: 10.5, color: "var(--app-teal)", marginTop: 1 }}>
                  {targetInfo.rule}
                </div>
              </div>
            </div>

            {/* Current Stage Deliverables Checklist Review */}
            <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 8, padding: "12px 14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)", textTransform: "uppercase", letterSpacing: "0.04em", display: "flex", alignItems: "center", gap: 5 }}>
                  <CheckSquare size={13} color="var(--app-teal)" />
                  Verify {currentStage} Deliverables ({completedList.length}/{currentInfo.requirements.length})
                </span>
                <span style={{ fontSize: 11, fontWeight: 600, color: completedList.length === currentInfo.requirements.length ? "#059669" : "var(--app-muted)" }}>
                  {completionPct}% verified
                </span>
              </div>

              {/* Progress Bar */}
              <div style={{ width: "100%", height: 5, background: "#f1f5f9", borderRadius: 3, overflow: "hidden", marginBottom: 10 }}>
                <div style={{ width: `${completionPct}%`, height: "100%", background: completionPct === 100 ? "#10b981" : "var(--app-teal)", transition: "width 0.2s" }} />
              </div>

              <div style={{ display: "grid", gap: 6, maxHeight: 150, overflowY: "auto", paddingRight: 4 }}>
                {currentInfo.requirements.map((req, rIdx) => {
                  const isChecked = completedList.includes(req);
                  return (
                    <label
                      key={rIdx}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 8,
                        fontSize: 11.5,
                        color: isChecked ? "var(--app-ink)" : "var(--app-slate)",
                        cursor: "pointer",
                        userSelect: "none",
                        padding: "4px 6px",
                        borderRadius: 4,
                        background: isChecked ? "#f0fdf4" : "transparent"
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleDeliverable(req)}
                        style={{ marginTop: 2, accentColor: "var(--app-teal)" }}
                      />
                      <span style={{ textDecoration: isChecked ? "line-through" : "none", color: isChecked ? "#15803d" : "inherit" }}>
                        {req}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Matter & Court Parameters Update */}
            <div style={{ display: "grid", gap: 12 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-slate)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                Update Court Record & Next Roznama Date
              </span>

              <div className="modal-two-col-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--app-ink)", marginBottom: 4 }}>
                    Case / Suit / Petition No. & Year
                  </label>
                  <input
                    type="text"
                    value={caseNumber}
                    onChange={(e) => setCaseNumber(e.target.value)}
                    placeholder="e.g. Special Civil Suit 118/2026 or Bail Appln 142/2026"
                    style={{
                      width: "100%",
                      height: 34,
                      fontSize: 12,
                      padding: "0 10px",
                      borderRadius: 6,
                      border: "1px solid var(--app-border)"
                    }}
                  />
                  <small style={{ fontSize: 10, color: "var(--app-muted)", display: "block", marginTop: 2 }}>
                    Update when registry clears scrutiny and assigns formal court number.
                  </small>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--app-ink)", marginBottom: 4 }}>
                    Next Court Hearing / Roznama Date
                  </label>
                  <input
                    type="date"
                    value={nextDate}
                    onChange={(e) => setNextDate(e.target.value)}
                    style={{
                      width: "100%",
                      height: 34,
                      fontSize: 12,
                      padding: "0 10px",
                      borderRadius: 6,
                      border: "1px solid var(--app-border)"
                    }}
                  />
                  <small style={{ fontSize: 10, color: "var(--app-muted)", display: "block", marginTop: 2 }}>
                    Scheduled appearance before Presiding Judge / Registrar.
                  </small>
                </div>
              </div>

              <div className="modal-two-col-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--app-ink)", marginBottom: 4 }}>
                    Next Scheduled Action / Purpose
                  </label>
                  <input
                    type="text"
                    value={nextAction}
                    onChange={(e) => setNextAction(e.target.value)}
                    placeholder="e.g. Await Bailiff service report; Hearing on Exh 5"
                    style={{
                      width: "100%",
                      height: 34,
                      fontSize: 12,
                      padding: "0 10px",
                      borderRadius: 6,
                      border: "1px solid var(--app-border)"
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--app-ink)", marginBottom: 4 }}>
                    Court Forum / Hall
                  </label>
                  <input
                    type="text"
                    value={courtForum}
                    onChange={(e) => setCourtForum(e.target.value)}
                    placeholder="e.g. Civil Court Senior Division, Pune (Hall 4)"
                    style={{
                      width: "100%",
                      height: 34,
                      fontSize: 12,
                      padding: "0 10px",
                      borderRadius: 6,
                      border: "1px solid var(--app-border)"
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--app-ink)", marginBottom: 4 }}>
                  Chamber Roznama Transition Note
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Record judicial findings, order summary, registry clearances, or instructions for junior advocate..."
                  style={{
                    width: "100%",
                    fontSize: 12,
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid var(--app-border)",
                    fontFamily: "inherit",
                    resize: "vertical"
                  }}
                />
              </div>
            </div>
          </div>

          {/* Modal Action Footer */}
          <div
            className="modal-action-footer"
            style={{
              padding: "14px 22px",
              borderTop: "1px solid var(--app-border)",
              background: "#fbfcfc",
              display: "flex",
              justifyContent: "flex-end",
              gap: 10
            }}
          >
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={isSubmitting}
              style={{ fontSize: 12 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              disabled={isSubmitting}
              style={{
                fontSize: 12,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "var(--app-teal)",
                borderColor: "var(--app-teal)"
              }}
            >
              <span>{isSubmitting ? "Advancing Stage..." : `Confirm & Advance to "${targetStage}"`}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
