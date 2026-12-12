import React, { useMemo, useState } from "react";
import { AlertCircle, Landmark, MapPin, ScrollText, Trash2, X } from "lucide-react";
import type { ApiLandRecord, ApiLandRecordCreate, ApiMatter, ApiProceeding } from "../../lib/api";
import { LockedContextBadge, SearchableSelect, type SearchableOption } from "../common";

export type PropertyParcelData = {
  id?: string;
  matter_id: string;
  proceeding_id?: string | null;
  title: string;
  status: string;
  record_type: string;
  reference: string;
  village: string;
  taluka?: string | null;
  district?: string | null;
  source?: string | null;
  notes?: string | null;
  docs?: string[];
};

const RECORD_TYPE_OPTIONS = [
  "7/12 Extract (Satbara)",
  "Property Card (CTS/PR Card)",
  "Mutation Entry (Ferfar 6-D)",
  "30-Year Search Report",
  "Title Certificate",
  "Index II Extract",
  "Zone / DP Certificate",
  "Partition Deed / Sanad",
  "Other Revenue Record"
];

const STATUS_OPTIONS = [
  { value: "Title review", label: "Title review (Under chamber scrutiny)" },
  { value: "Mutation linked", label: "Mutation linked (Ferfar recorded)" },
  { value: "Evidence collected", label: "Evidence collected (Certified copies in vault)" },
  { value: "Search cleared", label: "Search cleared (Clean 30-yr non-encumbrance)" },
  { value: "verified", label: "Verified (Statutory clearance)" },
  { value: "draft", label: "Draft (Initial parcel intake)" }
];

export function PropertyParcelModal({
  initial,
  matters,
  proceedings = [],
  defaultMatterId,
  onClose,
  onSave,
  onDelete
}: {
  initial?: PropertyParcelData | ApiLandRecord | null;
  matters: ApiMatter[];
  proceedings?: ApiProceeding[];
  defaultMatterId?: string;
  onClose: () => void;
  onSave: (parcel: ApiLandRecordCreate, id?: string) => void | Promise<any>;
  onDelete?: (id: string) => void | Promise<any>;
}) {
  const [title, setTitle] = useState(initial?.title || "");
  const [matterId, setMatterId] = useState(initial?.matter_id || defaultMatterId || matters[0]?.id || "");
  const [proceedingId, setProceedingId] = useState(initial?.proceeding_id || "");
  const [recordType, setRecordType] = useState(initial?.record_type || "7/12 Extract (Satbara)");
  const [reference, setReference] = useState(
    initial?.reference || (initial as any)?.ref || ""
  );
  const [village, setVillage] = useState(
    initial?.village || ((initial as any)?.loc ? (initial as any).loc.split(",")[0]?.trim() : "") || ""
  );
  const [taluka, setTaluka] = useState(initial?.taluka || "Haveli");
  const [district, setDistrict] = useState(initial?.district || "Pune");
  const [status, setStatus] = useState(initial?.status || "Title review");
  const [source, setSource] = useState(initial?.source || "Mahabhumi / IGR Maharashtra");
  const [docsString, setDocsString] = useState(
    (initial as any)?.docs ? (initial as any).docs.join(", ") : "7/12 Extract, CTS Card, Search Report"
  );
  const [notes, setNotes] = useState(initial?.notes || "");
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const lockedMatter = defaultMatterId ? matters.find((m) => m.id === defaultMatterId) : null;

  const matterOptions = useMemo<SearchableOption[]>(
    () =>
      matters.map((m) => ({
        value: m.id,
        label: m.title,
        sublabel: m.practice_area || undefined,
        badge: m.priority || undefined,
        badgeTone: m.priority === "critical" ? "coral" : m.priority === "high" ? "gold" : "slate"
      })),
    [matters]
  );

  // Available proceedings for selected matter
  const filteredProceedings = useMemo(
    () => proceedings.filter((p) => p.matter_id === matterId),
    [proceedings, matterId]
  );

  const titleInvalid = attemptedSubmit && !title.trim();
  const matterInvalid = attemptedSubmit && !matterId;
  const recordTypeInvalid = attemptedSubmit && !recordType.trim();
  const referenceInvalid = attemptedSubmit && !reference.trim();
  const villageInvalid = attemptedSubmit && !village.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);

    if (titleInvalid || matterInvalid || recordTypeInvalid || referenceInvalid || villageInvalid) {
      return;
    }

    if (!title.trim() || !matterId || !recordType.trim() || !reference.trim() || !village.trim()) {
      return;
    }

    const docs = docsString
      .split(",")
      .map((d: string) => d.trim())
      .filter(Boolean);

    const payload: ApiLandRecordCreate & { docs?: string[] } = {
      matter_id: matterId,
      proceeding_id: proceedingId || null,
      title: title.trim(),
      record_type: recordType.trim(),
      reference: reference.trim(),
      village: village.trim(),
      taluka: taluka.trim() || null,
      district: district.trim() || null,
      status: status,
      source: source.trim() || null,
      notes: notes.trim() || null,
      docs
    };

    try {
      setIsSubmitting(true);
      await onSave(payload, initial?.id);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!initial?.id || !onDelete) return;
    if (window.confirm(`Are you sure you want to remove parcel record "${title}"?`)) {
      try {
        setIsSubmitting(true);
        await onDelete(initial.id);
        onClose();
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <div className="modal-layer">
      <div className="drawer-scrim" onClick={onClose} />
      <div
        className="task-modal"
        style={{
          background: "white",
          borderRadius: 14,
          width: "min(640px, 95%)",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          zIndex: 100,
          position: "relative",
          boxShadow: "0 24px 60px rgba(16, 34, 55, 0.22)",
          overflow: "hidden"
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "18px 24px",
            borderBottom: "1px solid var(--app-border)",
            background: "#fafbfc"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: "rgba(15, 118, 110, 0.1)",
                color: "var(--app-teal)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <Landmark size={18} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--app-ink)" }}>
                {initial?.id ? "Edit Land / Property Parcel" : "Register Land / Property Parcel"}
              </h2>
              <p style={{ margin: "2px 0 0", fontSize: 11, color: "var(--app-muted)" }}>
                Revenue registry, survey Gat / CTS index, and chain of title instrument linking.
              </p>
            </div>
          </div>
          <button className="icon-button" onClick={onClose} title="Close">
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          id="parcel-form"
          style={{
            padding: "20px 24px",
            overflowY: "auto",
            display: "grid",
            gap: 16
          }}
        >
          {/* Parcel Title */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>
                Parcel / Property Name <span style={{ color: "#ef4444" }}>*</span>
              </span>
              {titleInvalid && (
                <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                  <AlertCircle size={11} /> Compulsory
                </span>
              )}
            </div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Survey 48/2 · CTS 109 Wakad Residential Parcel"
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 7,
                border: titleInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                background: titleInvalid ? "#fff5f5" : "white",
                fontSize: 13,
                outline: "none",
                transition: "all 0.15s ease"
              }}
            />
            {titleInvalid && (
              <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                <AlertCircle size={12} /> Compulsory: Parcel name cannot be empty
              </span>
            )}
          </div>

          {/* Linked Matter & Proceeding (2 columns) */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>
                  Linked Legal Matter <span style={{ color: "#ef4444" }}>*</span>
                </span>
                {matterInvalid && (
                  <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                    <AlertCircle size={11} /> Compulsory
                  </span>
                )}
              </div>
              {lockedMatter ? (
                <LockedContextBadge label={lockedMatter.title} sublabel="Locked to current matter" tag="Matter Context" />
              ) : (
                <SearchableSelect
                  options={matterOptions}
                  value={matterId}
                  onChange={(val) => {
                    setMatterId(val);
                    setProceedingId("");
                  }}
                  placeholder="Select matter..."
                  triggerStyle={
                    matterInvalid
                      ? { border: "1.5px solid #ef4444", background: "#fff5f5" }
                      : undefined
                  }
                  searchPlaceholder="Search legal matter by title..."
                />
              )}
              {matterInvalid && (
                <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                  <AlertCircle size={12} /> Compulsory: Choose a legal matter
                </span>
              )}
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>
                  Connected Proceeding <span style={{ fontSize: 10, color: "var(--app-muted)", fontWeight: 400 }}>(Optional)</span>
                </span>
              </div>
              <select
                value={proceedingId}
                onChange={(e) => setProceedingId(e.target.value)}
                style={{
                  width: "100%",
                  height: 38,
                  padding: "0 10px",
                  borderRadius: 7,
                  border: "1px solid var(--app-border)",
                  background: "white",
                  fontSize: 12,
                  outline: "none"
                }}
              >
                <option value="">General matter registry (No court proceeding link)</option>
                {filteredProceedings.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} {p.reference ? `(${p.reference})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Record Type & Survey Reference (2 columns) */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>
                  Primary Record Type <span style={{ color: "#ef4444" }}>*</span>
                </span>
                {recordTypeInvalid && (
                  <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                    <AlertCircle size={11} /> Compulsory
                  </span>
                )}
              </div>
              <select
                value={recordType}
                onChange={(e) => setRecordType(e.target.value)}
                style={{
                  width: "100%",
                  height: 38,
                  padding: "0 10px",
                  borderRadius: 7,
                  border: recordTypeInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                  background: recordTypeInvalid ? "#fff5f5" : "white",
                  fontSize: 12,
                  outline: "none"
                }}
              >
                {RECORD_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {recordTypeInvalid && (
                <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                  <AlertCircle size={12} /> Compulsory: Select record type
                </span>
              )}
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>
                  Survey / Gat / CTS Ref <span style={{ color: "#ef4444" }}>*</span>
                </span>
                {referenceInvalid && (
                  <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                    <AlertCircle size={11} /> Compulsory
                  </span>
                )}
              </div>
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. Survey 48/2 · CTS 109"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 7,
                  border: referenceInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                  background: referenceInvalid ? "#fff5f5" : "white",
                  fontSize: 13,
                  outline: "none"
                }}
              />
              {referenceInvalid && (
                <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                  <AlertCircle size={12} /> Compulsory: Survey / CTS ref cannot be empty
                </span>
              )}
            </div>
          </div>

          {/* Territorial Jurisdiction: Village, Taluka, District (3 columns) */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>
                  Village / Locality <span style={{ color: "#ef4444" }}>*</span>
                </span>
                {villageInvalid && (
                  <span style={{ color: "#dc2626", fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", gap: 3 }}>
                    <AlertCircle size={11} /> Compulsory
                  </span>
                )}
              </div>
              <input
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="e.g. Wakad"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 7,
                  border: villageInvalid ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                  background: villageInvalid ? "#fff5f5" : "white",
                  fontSize: 13,
                  outline: "none"
                }}
              />
              {villageInvalid && (
                <span style={{ color: "#dc2626", fontSize: 11, display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                  <AlertCircle size={12} /> Compulsory: Village required
                </span>
              )}
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>Taluka</span>
              </div>
              <input
                value={taluka}
                onChange={(e) => setTaluka(e.target.value)}
                placeholder="e.g. Haveli / Mulshi"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 7,
                  border: "1px solid var(--app-border)",
                  background: "white",
                  fontSize: 13,
                  outline: "none"
                }}
              />
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>District</span>
              </div>
              <input
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Pune"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 7,
                  border: "1px solid var(--app-border)",
                  background: "white",
                  fontSize: 13,
                  outline: "none"
                }}
              />
            </div>
          </div>

          {/* Status & Issuing Authority Source (2 columns) */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>Title Status</span>
              </div>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                style={{
                  width: "100%",
                  height: 38,
                  padding: "0 10px",
                  borderRadius: 7,
                  border: "1px solid var(--app-border)",
                  background: "white",
                  fontSize: 12,
                  outline: "none"
                }}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>Issuing Office / Source</span>
              </div>
              <input
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="e.g. Mahabhumi / IGR Maharashtra"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 7,
                  border: "1px solid var(--app-border)",
                  background: "white",
                  fontSize: 13,
                  outline: "none"
                }}
              />
            </div>
          </div>

          {/* Chain of Title Documents Tags */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>
                Chain of Title Documents <span style={{ fontSize: 10, color: "var(--app-muted)", fontWeight: 400 }}>(Comma-separated tags)</span>
              </span>
            </div>
            <input
              value={docsString}
              onChange={(e) => setDocsString(e.target.value)}
              placeholder="e.g. 7/12 Extract, CTS Card, Search Report, Ferfar Entry 24/2026"
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 7,
                border: "1px solid var(--app-border)",
                background: "white",
                fontSize: 13,
                outline: "none"
              }}
            />
            <span style={{ fontSize: 10, color: "var(--app-muted)", marginTop: 4, display: "block" }}>
              These instruments will appear as clickable pills and link to corresponding evidence in the Documents Vault.
            </span>
          </div>

          {/* Notes / Title History Remarks */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>Title Chain Notes & Observations</span>
            </div>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. 30-year search conducted. Clean title chain from 1994 registered partition deed. Mutation entry verified under MLRC section 149."
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 7,
                border: "1px solid var(--app-border)",
                background: "white",
                fontSize: 12,
                outline: "none",
                resize: "vertical"
              }}
            />
          </div>
        </form>

        {/* Modal Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: initial?.id && onDelete ? "space-between" : "flex-end",
            alignItems: "center",
            padding: "14px 24px",
            borderTop: "1px solid var(--app-border)",
            background: "#fafbfc"
          }}
        >
          {initial?.id && onDelete && (
            <button
              type="button"
              className="secondary-button"
              onClick={handleDelete}
              disabled={isSubmitting}
              style={{ color: "#ef4444", borderColor: "#fecaca" }}
            >
              <Trash2 size={14} /> Remove parcel
            </button>
          )}

          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" className="secondary-button" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </button>
            <button
              type="submit"
              form="parcel-form"
              className="primary-button"
              disabled={isSubmitting}
              style={{ background: "var(--app-teal)", borderColor: "var(--app-teal)" }}
            >
              {isSubmitting ? "Saving Parcel..." : initial?.id ? "Update Parcel" : "Register Parcel"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
