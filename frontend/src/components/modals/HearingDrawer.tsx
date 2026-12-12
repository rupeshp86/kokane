import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, Calendar, CalendarDays, Check, Clock, FileText, Gavel, Info, Scale, Sparkles, X } from "lucide-react";
import type { ApiMatter, ApiProceeding } from "../../lib/api";
import { LockedContextBadge, SearchableSelect, type SearchableOption } from "../common";

export function HearingDrawer({
  matters,
  proceedings,
  defaultMatterId,
  defaultProceedingId,
  onClose,
  onSave
}: {
  matters: ApiMatter[];
  proceedings: ApiProceeding[];
  defaultMatterId?: string;
  defaultProceedingId?: string;
  onClose: () => void;
  onSave: (data: {
    matterId: string;
    proceedingId?: string;
    forum: string;
    outcome: string;
    nextDate?: string;
    addFollowUpTask?: boolean;
  }) => void;
}) {
  // 1. Resolve matter
  const initialMatterId = useMemo(() => {
    if (defaultMatterId) return defaultMatterId;
    if (defaultProceedingId) {
      const proc = proceedings.find((p) => p.id === defaultProceedingId);
      if (proc?.matter_id) return proc.matter_id;
    }
    return matters[0]?.id || "";
  }, [defaultMatterId, defaultProceedingId, proceedings, matters]);

  const [matterId, setMatterId] = useState(initialMatterId);

  // Sync matterId whenever defaultMatterId or defaultProceedingId prop updates
  useEffect(() => {
    if (defaultMatterId) {
      setMatterId(defaultMatterId);
    } else if (defaultProceedingId) {
      const proc = proceedings.find((p) => p.id === defaultProceedingId);
      if (proc?.matter_id) setMatterId(proc.matter_id);
    } else if (!matterId && matters.length > 0) {
      setMatterId(matters[0].id);
    }
  }, [defaultMatterId, defaultProceedingId, proceedings, matters]);

  // 2. Filter proceedings for the selected matter
  const matterProceedings = useMemo(() => {
    if (!matterId) return [];
    return proceedings.filter((p) => p.matter_id === matterId);
  }, [proceedings, matterId]);

  // 3. Resolve proceeding
  const initialProceedingId = useMemo(() => {
    if (defaultProceedingId && matterProceedings.some((p) => p.id === defaultProceedingId)) {
      return defaultProceedingId;
    }
    return matterProceedings[0]?.id || "";
  }, [defaultProceedingId, matterProceedings]);

  const [proceedingId, setProceedingId] = useState(initialProceedingId);

  // When matterId or proceedings change, ensure proceedingId is valid and auto-selected
  useEffect(() => {
    if (defaultProceedingId && matterProceedings.some((p) => p.id === defaultProceedingId)) {
      setProceedingId(defaultProceedingId);
    } else if (matterProceedings.length > 0) {
      if (!matterProceedings.some((p) => p.id === proceedingId)) {
        setProceedingId(matterProceedings[0].id);
      }
    } else {
      setProceedingId("");
    }
  }, [defaultProceedingId, matterId, matterProceedings]);

  // Current matter & proceeding records
  const currentMatter = useMemo(() => matters.find((m) => m.id === matterId), [matters, matterId]);
  const currentProceeding = useMemo(() => proceedings.find((p) => p.id === proceedingId), [proceedings, proceedingId]);

  const lockedMatter = defaultMatterId ? currentMatter : null;
  const lockedProceeding = defaultProceedingId ? proceedings.find((p) => p.id === defaultProceedingId) : null;

  // Forum auto-selection
  const [forum, setForum] = useState(() => {
    return currentProceeding?.forum || currentMatter?.court_forum || "Pune District & Sessions Court";
  });

  // Automatically update forum when current proceeding or matter changes
  useEffect(() => {
    const defaultF = currentProceeding?.forum || currentMatter?.court_forum;
    if (defaultF) {
      setForum(defaultF);
    }
  }, [currentProceeding, currentMatter]);

  const [outcome, setOutcome] = useState("");
  const [nextDate, setNextDate] = useState("");
  const [followUp, setFollowUp] = useState(true);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  // Searchable options for Matters
  const matterOptions = useMemo<SearchableOption[]>(
    () =>
      matters.map((m) => ({
        value: m.id,
        label: m.title,
        sublabel: m.case_number || m.court_forum || undefined,
        badge: m.practice_area,
        badgeTone: "teal" as const
      })),
    [matters]
  );

  // Searchable options for Proceedings
  const proceedingOptions = useMemo<SearchableOption[]>(
    () =>
      matterProceedings.map((p) => ({
        value: p.id,
        label: p.title,
        sublabel: `${p.forum || "Court"} ${p.reference ? `· Ref: ${p.reference}` : ""}`,
        badge: p.status || undefined,
        badgeTone: "teal" as const
      })),
    [matterProceedings]
  );

  // Quick preset dates helpers (+7, +14, +30 days)
  const handleSetQuickDate = (daysAhead: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    d.setHours(10, 30, 0, 0); // 10:30 AM standard court call time
    const tzOffset = d.getTimezoneOffset() * 60000;
    const localISOTime = new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
    setNextDate(localISOTime);
  };

  const quickOutcomePresets = [
    "Arguments heard in part; adjourned for further hearing.",
    "Notice issued to opponent; say awaited.",
    "Bail application heard; reserved for final order.",
    "Bail granted subject to solvent surety of ₹50,000.",
    "Written statement filed; issues to be framed.",
    "Exhibit 5 injunction application argued; status quo extended."
  ];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    if (!matterId || !outcome.trim()) return;

    const resolvedPid = proceedingId || (matterProceedings.length > 0 ? matterProceedings[0].id : undefined);

    onSave({
      matterId,
      proceedingId: resolvedPid,
      forum: forum.trim() || currentMatter?.court_forum || "District Court",
      outcome: outcome.trim(),
      nextDate: nextDate || undefined,
      addFollowUpTask: followUp
    });
  };

  const matterInvalid = attemptedSubmit && !matterId;
  const outcomeInvalid = attemptedSubmit && !outcome.trim();

  return (
    <div className="drawer-layer">
      <div className="drawer-scrim" onClick={onClose} />
      <div className="hearing-drawer">
        <div className="drawer-header">
          <div>
            <span className="eyebrow">COURT HEARING ROZNAMA</span>
            <h2>Record Hearing Outcome</h2>
            <p>Capture judicial directions, Roznama record, next date, and compliance work.</p>
          </div>
          <button className="icon-button" onClick={onClose} title="Close drawer"><X size={18} /></button>
        </div>

        <form onSubmit={submit} className="drawer-content" style={{ display: "grid", gap: 14 }}>
          {/* Matter Selector */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>
                Legal Matter *
              </span>
              {matterInvalid && (
                <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                  <AlertCircle size={11} /> Compulsory
                </span>
              )}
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
                onChange={(newMid) => {
                  setMatterId(newMid);
                  const m = matters.find((x) => x.id === newMid);
                  if (m?.court_forum) setForum(m.court_forum);
                }}
                placeholder="Search and choose legal matter..."
                searchPlaceholder="Search matters by title, case number, court forum..."
                itemName="matters"
              />
            )}
          </div>

          {/* Connected Proceeding Selector */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>
                Connected Court Proceeding *
              </span>
              {proceedingId && (
                <span style={{ fontSize: 10, fontFamily: "monospace", color: "var(--app-muted)" }}>
                  ID: {proceedingId.slice(0, 8)}
                </span>
              )}
            </div>

            {lockedProceeding ? (
              <LockedContextBadge
                label={lockedProceeding.title}
                sublabel={lockedProceeding.reference || lockedProceeding.forum || undefined}
                tag="Locked to this proceeding"
              />
            ) : matterProceedings.length > 0 ? (
              <SearchableSelect
                options={proceedingOptions}
                value={proceedingId}
                onChange={(newPid) => {
                  setProceedingId(newPid);
                  const p = matterProceedings.find((x) => x.id === newPid);
                  if (p?.forum) setForum(p.forum);
                }}
                placeholder="Select connected court proceeding..."
                searchPlaceholder="Search proceedings for this matter..."
                itemName="proceedings"
              />
            ) : (
              <div style={{ background: "#f0fdfa", border: "1px solid #ccfbf1", padding: "10px 12px", borderRadius: 8, fontSize: 11.5, color: "#115e59" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
                  <Info size={14} color="var(--app-teal)" />
                  <span>Primary Proceeding Auto-Link</span>
                </div>
                <div style={{ fontSize: 11, marginTop: 4, color: "#0f766e", lineHeight: 1.4 }}>
                  No separate proceedings registered yet for this matter. Saving this hearing will automatically link and register <strong>"{currentMatter?.case_type || currentMatter?.title || "Main Court Proceeding"}"</strong> to ensure court compliance.
                </div>
              </div>
            )}
          </div>

          {/* Forum / Court */}
          <label>
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)", display: "block", marginBottom: 4 }}>
              Court Forum / Bench
            </span>
            <input
              value={forum}
              onChange={(e) => setForum(e.target.value)}
              placeholder="e.g. Civil Court Senior Division, Pune · Court Hall No. 4"
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 7,
                border: "1px solid var(--app-border)",
                fontSize: 12,
                boxSizing: "border-box"
              }}
            />
          </label>

          {/* Hearing Outcome / Order Summary */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>
                Hearing Outcome / Roznama Summary *
              </span>
              {outcomeInvalid && (
                <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                  <AlertCircle size={11} /> Compulsory
                </span>
              )}
            </div>
            <textarea
              required
              rows={4}
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="e.g. Arguments heard in part on bail plea. State directed to produce case diary. Accused remanded to judicial custody."
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 7,
                border: outcomeInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                background: outcomeInvalid ? "#fff5f5" : "white",
                fontSize: 12,
                lineHeight: 1.45,
                boxSizing: "border-box",
                resize: "vertical"
              }}
            />
            {outcomeInvalid && (
              <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                <AlertCircle size={12} /> Compulsory: Hearing outcome / Roznama summary cannot be empty
              </span>
            )}

            {/* Quick Roznama Presets */}
            <div style={{ marginTop: 6 }}>
              <span style={{ fontSize: 10, color: "var(--app-muted)", display: "block", marginBottom: 4 }}>
                ⚡ Quick Roznama Presets:
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {quickOutcomePresets.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setOutcome((prev) => (prev ? `${prev} ${preset}` : preset))}
                    style={{
                      fontSize: 10,
                      background: "var(--app-canvas)",
                      border: "1px solid var(--app-border)",
                      padding: "2px 8px",
                      borderRadius: 4,
                      color: "var(--app-slate)",
                      cursor: "pointer",
                      textAlign: "left"
                    }}
                    title="Click to insert into outcome summary"
                  >
                    + {preset.length > 38 ? `${preset.slice(0, 36)}…` : preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Next Hearing Date & Time */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>
                Next Hearing Date & Time
              </span>
              <div style={{ display: "flex", gap: 4 }}>
                <button
                  type="button"
                  onClick={() => handleSetQuickDate(7)}
                  style={{ fontSize: 10, padding: "1px 6px", background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", borderRadius: 4, cursor: "pointer", fontWeight: 600 }}
                  title="Schedule 7 days from now"
                >
                  +7 Days
                </button>
                <button
                  type="button"
                  onClick={() => handleSetQuickDate(14)}
                  style={{ fontSize: 10, padding: "1px 6px", background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", borderRadius: 4, cursor: "pointer", fontWeight: 600 }}
                  title="Schedule 14 days from now"
                >
                  +14 Days
                </button>
                <button
                  type="button"
                  onClick={() => handleSetQuickDate(30)}
                  style={{ fontSize: 10, padding: "1px 6px", background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", borderRadius: 4, cursor: "pointer", fontWeight: 600 }}
                  title="Schedule 30 days from now"
                >
                  +30 Days
                </button>
              </div>
            </div>
            <input
              type="datetime-local"
              value={nextDate}
              onChange={(e) => setNextDate(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 7,
                border: "1px solid var(--app-border)",
                fontSize: 12,
                boxSizing: "border-box"
              }}
            />
          </div>

          {/* Follow-up preparation task checkbox */}
          <label style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer", padding: "8px 10px", background: "var(--app-canvas)", borderRadius: 7, border: "1px solid var(--app-border)" }}>
            <input
              type="checkbox"
              checked={followUp}
              onChange={(e) => setFollowUp(e.target.checked)}
              style={{ marginTop: 2, accentColor: "var(--app-teal)" }}
            />
            <div>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--app-ink)", display: "block" }}>
                Automatically schedule follow-up preparation task
              </span>
              <span style={{ fontSize: 11, color: "var(--app-muted)", display: "block", marginTop: 2 }}>
                Creates a high-priority preparation task in your Work Plan due on the next scheduled date.
              </span>
            </div>
          </label>

          {/* Drawer Footer Actions */}
          <div className="drawer-footer" style={{ marginTop: 8 }}>
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "var(--app-teal)", borderColor: "var(--app-teal)" }}
            >
              <Gavel size={14} /> Record & Save Outcome
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
