import React from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck,
  FilePlus,
  FileText,
  Landmark,
  MapPin,
  Pencil,
  ScrollText,
  ShieldCheck,
  Upload,
  X
} from "lucide-react";
import type { ApiDocument, ApiMatter } from "../../lib/api";

export type TitleChainParcel = {
  id: string;
  matter_id: string;
  matter_name?: string;
  title: string;
  ref?: string;
  reference?: string;
  loc?: string;
  village?: string;
  taluka?: string | null;
  district?: string | null;
  status: string;
  record_type?: string;
  source?: string | null;
  notes?: string | null;
  docs?: string[];
};

export function TitleChainModal({
  parcel,
  matter,
  documents = [],
  onClose,
  onEditParcel,
  onPreviewDoc,
  onUploadDoc,
  onNotify
}: {
  parcel: TitleChainParcel;
  matter?: ApiMatter;
  documents?: ApiDocument[];
  onClose: () => void;
  onEditParcel?: (parcel: TitleChainParcel) => void;
  onPreviewDoc?: (doc: ApiDocument) => void;
  onUploadDoc?: (matterId: string, prefillTitle: string) => void;
  onNotify?: (msg: string) => void;
}) {
  const reference = parcel.reference || parcel.ref || "Survey Reference";
  const location =
    parcel.loc ||
    [parcel.village, parcel.taluka, parcel.district].filter(Boolean).join(", ") ||
    "Pune, Maharashtra";
  const docsList = parcel.docs && parcel.docs.length > 0 ? parcel.docs : ["7/12 Extract", "Property Card", "Search Report"];

  // Match each doc in chain with actual vault document if present
  const matchedDocs = docsList.map((docName) => {
    const matched = documents.find(
      (d) =>
        (d.matter_id === parcel.matter_id || !parcel.matter_id) &&
        (d.name.toLowerCase().includes(docName.toLowerCase()) ||
          docName.toLowerCase().includes(d.name.toLowerCase()) ||
          (docName.includes("7/12") && d.name.toLowerCase().includes("7/12")) ||
          (docName.includes("CTS") && (d.name.toLowerCase().includes("cts") || d.name.toLowerCase().includes("card"))) ||
          (docName.includes("Search") && d.name.toLowerCase().includes("search")) ||
          (docName.includes("Ferfar") && d.name.toLowerCase().includes("mutation")))
    );
    return { name: docName, document: matched };
  });

  const getStatusTone = (st: string) => {
    const lower = st.toLowerCase();
    if (lower.includes("verified") || lower.includes("cleared")) return "teal";
    if (lower.includes("mutation") || lower.includes("evidence")) return "indigo";
    if (lower.includes("dispute") || lower.includes("critical")) return "coral";
    return "gold";
  };

  const statusTone = getStatusTone(parcel.status);

  return (
    <div className="modal-layer">
      <div className="drawer-scrim" onClick={onClose} />
      <div
        className="task-modal"
        style={{
          background: "white",
          borderRadius: 14,
          width: "min(720px, 95%)",
          maxHeight: "92vh",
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
                width: 38,
                height: 38,
                borderRadius: 8,
                background: "rgba(15, 118, 110, 0.1)",
                color: "var(--app-teal)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <ShieldCheck size={20} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--app-ink)" }}>
                  Chain of Title & Revenue Dossier
                </h2>
                <span className={`status-chip ${statusTone}`} style={{ fontSize: 10, textTransform: "capitalize" }}>
                  {parcel.status}
                </span>
              </div>
              <p style={{ margin: "2px 0 0", fontSize: 11, color: "var(--app-muted)" }}>
                Survey verification, mutation chronological pedigree, and statutory encumbrance ledger.
              </p>
            </div>
          </div>
          <button className="icon-button" onClick={onClose} title="Close">
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div style={{ padding: "20px 24px", overflowY: "auto", display: "grid", gap: 18 }}>
          {/* Parcel Primary Summary Card */}
          <div
            style={{
              background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
              border: "1px solid var(--app-border)",
              borderRadius: 10,
              padding: 16,
              display: "grid",
              gap: 10
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
              <div>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    color: "var(--app-teal)",
                    display: "block",
                    marginBottom: 2
                  }}
                >
                  {parcel.record_type || "Revenue Parcel Record"}
                </span>
                <h3 style={{ margin: 0, fontSize: 16, color: "var(--app-ink)", fontWeight: 700 }}>{parcel.title}</h3>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 6, flexWrap: "wrap", fontSize: 11, color: "var(--app-slate)" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Landmark size={13} style={{ color: "var(--app-muted)" }} /> <strong>Ref:</strong> {reference}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <MapPin size={13} style={{ color: "var(--app-muted)" }} /> <strong>Jurisdiction:</strong> {location}
                  </span>
                </div>
              </div>

              {onEditParcel && (
                <button
                  type="button"
                  className="secondary-button small"
                  onClick={() => {
                    onClose();
                    onEditParcel(parcel);
                  }}
                  style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11 }}
                >
                  <Pencil size={12} /> Edit Parcel
                </button>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 10,
                marginTop: 6,
                paddingTop: 10,
                borderTop: "1px solid rgba(0,0,0,0.06)",
                fontSize: 11
              }}
            >
              <div>
                <span style={{ color: "var(--app-muted)", display: "block", fontSize: 10 }}>LINKED LEGAL MATTER</span>
                <strong style={{ color: "var(--app-teal)", fontSize: 11 }}>
                  {matter?.title || parcel.matter_name || "Chamber Matter"}
                </strong>
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", display: "block", fontSize: 10 }}>ISSUING AUTHORITY / SOURCE</span>
                <strong style={{ color: "var(--app-ink)", fontSize: 11 }}>
                  {parcel.source || "Mahabhumi / IGR Maharashtra"}
                </strong>
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", display: "block", fontSize: 10 }}>TITLE AUDIT DISPOSITION</span>
                <strong style={{ color: "var(--app-ink)", fontSize: 11 }}>
                  {parcel.status === "verified" || parcel.status === "Search cleared"
                    ? "Statutory Non-Encumbrance Cleared"
                    : "Active Scrutiny & Injunction Due Diligence"}
                </strong>
              </div>
            </div>
          </div>

          {/* Chronological Title Chain & Instruments */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <ScrollText size={15} style={{ color: "var(--app-teal)" }} />
                <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "var(--app-ink)" }}>
                  Chain of Title Documents ({docsList.length})
                </h4>
              </div>
              {onUploadDoc && (
                <button
                  type="button"
                  className="secondary-button small"
                  onClick={() => {
                    onUploadDoc(parcel.matter_id, `Title Document - ${parcel.title}`);
                  }}
                  style={{ fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  <Upload size={12} /> Upload Instrument
                </button>
              )}
            </div>

            <div style={{ display: "grid", gap: 8 }}>
              {matchedDocs.map((item, idx) => {
                const hasDoc = Boolean(item.document);
                return (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 14px",
                      borderRadius: 8,
                      border: "1px solid var(--app-border)",
                      background: hasDoc ? "white" : "#fafafa",
                      gap: 12
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 6,
                          background: hasDoc ? "rgba(15, 118, 110, 0.08)" : "rgba(100, 116, 139, 0.08)",
                          color: hasDoc ? "var(--app-teal)" : "var(--app-muted)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0
                        }}
                      >
                        {hasDoc ? <FileCheck size={16} /> : <ScrollText size={16} />}
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>{item.name}</span>
                          {hasDoc ? (
                            <span
                              style={{
                                fontSize: 9,
                                background: "rgba(16, 185, 129, 0.12)",
                                color: "#059669",
                                padding: "1px 6px",
                                borderRadius: 4,
                                fontWeight: 600
                              }}
                            >
                              In Vault
                            </span>
                          ) : (
                            <span
                              style={{
                                fontSize: 9,
                                background: "rgba(245, 158, 11, 0.12)",
                                color: "#d97706",
                                padding: "1px 6px",
                                borderRadius: 4,
                                fontWeight: 600
                              }}
                            >
                              Pending Vault Upload
                            </span>
                          )}
                        </div>

                        <span style={{ fontSize: 10, color: "var(--app-muted)", display: "block", marginTop: 2 }}>
                          {hasDoc
                            ? `${item.document?.name} · ${(item.document?.size_bytes ? item.document.size_bytes / 1024 : 12).toFixed(1)} KB · ${item.document?.state || "Approved"}`
                            : `Instrument referenced in revenue dossier for ${reference}`}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      {hasDoc && onPreviewDoc && item.document && (
                        <button
                          type="button"
                          className="primary-button small"
                          onClick={() => onPreviewDoc(item.document!)}
                          style={{ fontSize: 11, padding: "4px 10px", display: "inline-flex", alignItems: "center", gap: 4 }}
                        >
                          <Eye size={12} /> Preview
                        </button>
                      )}
                      {!hasDoc && onUploadDoc && (
                        <button
                          type="button"
                          className="secondary-button small"
                          onClick={() => onUploadDoc(parcel.matter_id, `${item.name} - ${reference}`)}
                          style={{ fontSize: 11, padding: "4px 10px", display: "inline-flex", alignItems: "center", gap: 4 }}
                        >
                          <Upload size={12} /> Upload
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Legal Notes & Title History Strategy */}
          <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 14 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: "var(--app-slate)", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 6 }}>
              Title Search Observations & Case Theory
            </span>
            {parcel.notes ? (
              <p style={{ margin: 0, fontSize: 12, color: "var(--app-ink)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                {parcel.notes}
              </p>
            ) : (
              <p style={{ margin: 0, fontSize: 11, color: "var(--app-muted)", fontStyle: "italic" }}>
                No custom search observations recorded yet. Click <strong>Edit Parcel</strong> to log 30-year search milestones, mutation objections under Section 149 MLRC, or lis pendens warnings.
              </p>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "14px 24px",
            borderTop: "1px solid var(--app-border)",
            background: "#fafbfc"
          }}
        >
          <div style={{ fontSize: 11, color: "var(--app-muted)" }}>
            Survey ID: <code style={{ fontSize: 11 }}>{parcel.id}</code>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="secondary-button" onClick={onClose}>
              Close
            </button>
            {onEditParcel && (
              <button
                type="button"
                className="primary-button"
                onClick={() => {
                  onClose();
                  onEditParcel(parcel);
                }}
                style={{ background: "var(--app-teal)", borderColor: "var(--app-teal)" }}
              >
                <Pencil size={13} /> Edit Parcel Details
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
