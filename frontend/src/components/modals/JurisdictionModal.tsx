import React, { useState } from "react";
import { AlertCircle, Check, X } from "lucide-react";
import type { JurisdictionCategory, JurisdictionItem } from "../../types";
import { CATEGORY_LABEL_MAP, getJurisdictionCategoryIcon } from "../../constants/jurisdictionDefaults";

export function JurisdictionModal({
  jurisdictionItem,
  onClose,
  onSave,
  onNotify
}: {
  jurisdictionItem: JurisdictionItem | null;
  onClose: () => void;
  onSave: (item: JurisdictionItem) => void;
  onNotify: (msg: string) => void;
}) {
  const isEditing = Boolean(jurisdictionItem && jurisdictionItem.id);
  const [category, setCategory] = useState<JurisdictionCategory>(jurisdictionItem?.category || "district");
  const [title, setTitle] = useState(jurisdictionItem?.title || "");
  const [city, setCity] = useState(jurisdictionItem?.city || "Pune");
  const [benches, setBenches] = useState(jurisdictionItem?.benches || "");
  const [hierarchy, setHierarchy] = useState(jurisdictionItem?.hierarchy || "");
  const [activeForumsRaw, setActiveForumsRaw] = useState(jurisdictionItem?.activeForums ? jurisdictionItem.activeForums.join(", ") : "");
  const [status, setStatus] = useState<"active" | "inactive">(jurisdictionItem?.status || "active");
  const [notes, setNotes] = useState(jurisdictionItem?.notes || "");
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const titleInvalid = attemptedSubmit && !title.trim();
  const cityInvalid = attemptedSubmit && !city.trim();
  const hierarchyInvalid = attemptedSubmit && !hierarchy.trim();

  const handleApplyHierarchyPreset = (presetText: string) => {
    setHierarchy(presetText);
    onNotify("Applied statutory hierarchy preset");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    if (!title.trim() || !city.trim() || !hierarchy.trim()) {
      return;
    }
    const parsedForums = activeForumsRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const newItem: JurisdictionItem = {
      id: jurisdictionItem?.id || `juris_${Date.now()}`,
      category,
      categoryLabel: CATEGORY_LABEL_MAP[category],
      title: title.trim(),
      city: city.trim(),
      benches: benches.trim(),
      hierarchy: hierarchy.trim(),
      activeForums: parsedForums.length > 0 ? parsedForums : ["Principal Bench / Court Hall 1"],
      status,
      notes: notes.trim()
    };

    onSave(newItem);
    onClose();
  };

  const IconComp = getJurisdictionCategoryIcon(category);

  return (
    <div className="modal-layer">
      <div className="drawer-scrim" onClick={onClose} />
      <div className="task-modal" style={{ background: "white", padding: 24, borderRadius: 12, width: "min(680px, 94%)", zIndex: 100, position: "relative", maxHeight: "calc(100vh - 40px)", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, color: "var(--app-ink)", display: "flex", alignItems: "center", gap: 8 }}>
              <IconComp size={18} style={{ color: "var(--app-teal)" }} />
              {isEditing ? `Edit Jurisdiction: ${jurisdictionItem?.title}` : "Add New Forum / Jurisdiction"}
            </h2>
            <small style={{ color: "var(--app-muted)", fontSize: 11 }}>
              Configure judicial bench, territorial limits, statutory appeal escalation, and active court halls for chamber matters.
            </small>
          </div>
          <button className="icon-button" onClick={onClose}><X size={16} /></button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label className="filter-select" style={{ display: "grid", gap: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: "var(--app-ink)" }}>Jurisdiction Tier / Category *</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as JurisdictionCategory)}
                style={{ height: 34, padding: "0 10px", borderRadius: 6, border: "1px solid var(--app-border)", background: "white" }}
              >
                <option value="high_court">High Court & Benches</option>
                <option value="district">District Judiciary (Civil & Sessions)</option>
                <option value="revenue">Revenue Authorities (MLRC)</option>
                <option value="land_registry">Land & Property Registry (IGR / CTS)</option>
                <option value="tribunals">Tribunals & Commissions (RERA, NCLT, DRT)</option>
                <option value="special">Special & Consumer Courts</option>
              </select>
            </label>

            <label className="filter-select" style={{ display: "grid", gap: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: "var(--app-ink)" }}>City / Territorial Jurisdiction <span style={{ color: "#ef4444" }}>*</span></span>
                {cityInvalid && (
                  <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                    <AlertCircle size={11} /> Compulsory
                  </span>
                )}
              </div>
              <input
                className="input-text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Pune, Mumbai, Satara, Maharashtra State"
                style={{
                  height: 34,
                  padding: "0 10px",
                  borderRadius: 6,
                  border: cityInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                  background: cityInvalid ? "#fff5f5" : "white",
                  transition: "all 0.15s ease"
                }}
              />
              {cityInvalid && (
                <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
                  <AlertCircle size={12} /> Compulsory: City / territory cannot be empty
                </span>
              )}
            </label>
          </div>

          <label className="filter-select" style={{ display: "grid", gap: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: "var(--app-ink)" }}>Court / Authority Title <span style={{ color: "#ef4444" }}>*</span></span>
              {titleInvalid && (
                <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                  <AlertCircle size={11} /> Compulsory
                </span>
              )}
            </div>
            <input
              className="input-text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Pune District & Sessions Court, Supreme Court of India, MahaRERA Mumbai"
              style={{
                height: 34,
                padding: "0 10px",
                borderRadius: 6,
                border: titleInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                background: titleInvalid ? "#fff5f5" : "white",
                transition: "all 0.15s ease"
              }}
            />
            {titleInvalid && (
              <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
                <AlertCircle size={12} /> Compulsory: Court / authority title cannot be empty
              </span>
            )}
          </label>

          <label className="filter-select" style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: "var(--app-ink)" }}>Benches & Complex Locations</span>
            <input
              className="input-text"
              value={benches}
              onChange={(e) => setBenches(e.target.value)}
              placeholder="e.g. Shivajinagar Main Complex, Cantonment, Vadgaon Maval"
              style={{ height: 34, padding: "0 10px", borderRadius: 6, border: "1px solid var(--app-border)" }}
            />
          </label>

          {/* Statutory Hierarchy Preset Chips */}
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: "var(--app-ink)" }}>Statutory Appeal & Revision Pathway <span style={{ color: "#ef4444" }}>*</span></span>
              <span style={{ fontSize: 10, color: "var(--app-muted)" }}>Click preset to autofill statutory flow:</span>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button
                type="button"
                className="ghost-button small"
                onClick={() => handleApplyHierarchyPreset("CJJD ➔ CJSD ➔ District & Sessions Court ➔ Bombay High Court ➔ Supreme Court")}
                style={{ fontSize: 10, padding: "2px 8px", background: "var(--app-canvas)" }}
              >
                Civil Hierarchy
              </button>
              <button
                type="button"
                className="ghost-button small"
                onClick={() => handleApplyHierarchyPreset("JMFC ➔ Addl. Sessions Judge ➔ Principal District & Sessions Judge ➔ High Court ➔ Supreme Court")}
                style={{ fontSize: 10, padding: "2px 8px", background: "var(--app-canvas)" }}
              >
                Criminal Hierarchy
              </button>
              <button
                type="button"
                className="ghost-button small"
                onClick={() => handleApplyHierarchyPreset("Talathi ➔ Tahsildar (Sec 150) ➔ SDO / SDM (Sec 247) ➔ Collector (Sec 257) ➔ Div. Commissioner ➔ MRT / High Court")}
                style={{ fontSize: 10, padding: "2px 8px", background: "var(--app-canvas)" }}
              >
                Revenue MLRC
              </button>
              <button
                type="button"
                className="ghost-button small"
                onClick={() => handleApplyHierarchyPreset("Sub-Registrar ➔ District Registrar (Sec 72) ➔ Inspector General of Registration (IGR)")}
                style={{ fontSize: 10, padding: "2px 8px", background: "var(--app-canvas)" }}
              >
                Registration Hierarchy
              </button>
              <button
                type="button"
                className="ghost-button small"
                onClick={() => handleApplyHierarchyPreset("MahaRERA Adjudicating Officer / Authority ➔ MahaRERA Appellate Tribunal (REAT) ➔ Bombay High Court")}
                style={{ fontSize: 10, padding: "2px 8px", background: "var(--app-canvas)" }}
              >
                RERA Tribunal
              </button>
            </div>
            <input
              className="input-text"
              value={hierarchy}
              onChange={(e) => setHierarchy(e.target.value)}
              placeholder="e.g. Trial Forum ➔ Appellate Court ➔ High Court ➔ Supreme Court"
              style={{
                height: 34,
                padding: "0 10px",
                borderRadius: 6,
                border: hierarchyInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                background: hierarchyInvalid ? "#fff5f5" : "white",
                transition: "all 0.15s ease"
              }}
            />
            {hierarchyInvalid && (
              <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
                <AlertCircle size={12} /> Compulsory: Statutory hierarchy pathway cannot be empty
              </span>
            )}
          </div>

          <label className="filter-select" style={{ display: "grid", gap: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: "var(--app-ink)" }}>Active Court Halls & Sub-Forums</span>
              <span style={{ fontSize: 10, color: "var(--app-muted)" }}>Separate court halls by commas</span>
            </div>
            <input
              className="input-text"
              value={activeForumsRaw}
              onChange={(e) => setActiveForumsRaw(e.target.value)}
              placeholder="e.g. Court Hall 1 (PDJ), Court Hall 3 (CJSD), Court Hall 7 (Bail), Commercial Court"
              style={{ height: 34, padding: "0 10px", borderRadius: 6, border: "1px solid var(--app-border)" }}
            />
          </label>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 12 }}>
            <label className="filter-select" style={{ display: "grid", gap: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: "var(--app-ink)" }}>Operational Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
                style={{ height: 34, padding: "0 10px", borderRadius: 6, border: "1px solid var(--app-border)", background: "white" }}
              >
                <option value="active">Active (Practicing Forum)</option>
                <option value="inactive">Inactive / Archived</option>
              </select>
            </label>

            <label className="filter-select" style={{ display: "grid", gap: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: "var(--app-ink)" }}>Chamber Practice & Filing Notes</span>
              <input
                className="input-text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Filing counter timings, eCourts CIS code, advocate bar room details"
                style={{ height: 34, padding: "0 10px", borderRadius: 6, border: "1px solid var(--app-border)" }}
              />
            </label>
          </div>

          {(titleInvalid || cityInvalid || hierarchyInvalid) && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 6, color: "#b91c1c", fontSize: 11 }}>
              <AlertCircle size={14} style={{ flexShrink: 0 }} />
              <span>Please complete all compulsory fields highlighted above.</span>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Check size={14} /> {isEditing ? "Save Jurisdiction Changes" : "Add Forum to Practice"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
