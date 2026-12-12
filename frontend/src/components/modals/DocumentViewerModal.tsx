import React, { useState, useEffect } from "react";
import {
  AlertCircle,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  Edit2,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  Printer,
  Share2,
  ShieldCheck,
  X
} from "lucide-react";
import { api, type ApiClient, type ApiDocument, type ApiMatter } from "../../lib/api";
import { PdfViewer } from "../common";

export function DocumentViewerModal({
  doc,
  matters,
  clients,
  previewText,
  previewUrl,
  isLoading,
  onClose,
  onDownload,
  onEdit,
  onUpdateDocState,
  onApproveDoc,
  onShareToChat,
  onNotify
}: {
  doc: ApiDocument;
  matters?: ApiMatter[];
  clients?: ApiClient[];
  previewText: string | null;
  previewUrl?: string | null;
  isLoading?: boolean;
  onClose: () => void;
  onDownload: () => void;
  onEdit?: () => void;
  onUpdateDocState?: (docId: string, newState: string) => Promise<void> | void;
  onApproveDoc?: (docId: string) => Promise<void> | void;
  onShareToChat?: (doc: ApiDocument) => void;
  onNotify?: (msg: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<"preview" | "certificate">("preview");
  const [isSharingFile, setIsSharingFile] = useState<boolean>(false);

  // Prevent background scrolling while modal is open
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    const originalOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    document.body.classList.add("modal-open");

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.overscrollBehavior = originalOverscroll;
      document.body.classList.remove("modal-open");
    };
  }, []);

  const linkedMatter = matters?.find((m) => m.id === doc.matter_id);
  const linkedClient = clients?.find((c) => c.id === (linkedMatter?.client_id || (doc as any).client_id));

  // Sanitize phone for WhatsApp wa.me API (e.g. +91 98220 11223 -> 919822011223)
  const clientPhoneDigits = linkedClient?.phone ? linkedClient.phone.replace(/\D/g, "") : "";
  const waPhone = clientPhoneDigits.length === 10
    ? `91${clientPhoneDigits}`
    : clientPhoneDigits.length > 10
    ? clientPhoneDigits
    : "";

  const clientName = linkedClient?.name || "Client";
  const createdDate = new Date(doc.created_at);
  const dateStr = !isNaN(createdDate.getTime())
    ? createdDate.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
    : "Recent";

  const stateLabel =
    doc.state === "final"
      ? "Final Court Record"
      : doc.state === "approved"
      ? "Approved for Filing"
      : doc.state === "review"
      ? "Under Advocate Review"
      : doc.state === "certified_copy"
      ? "Certified True Court Copy"
      : "Draft Work in Progress";

  const mime = (doc.mime_type || "").toLowerCase();
  const fileName = doc.name.toLowerCase();
  const isPdf = mime === "application/pdf" || fileName.endsWith(".pdf");
  const isImage = mime.startsWith("image/") || /\.(png|jpe?g|webp|gif|svg)$/i.test(fileName);
  const isText = mime === "text/plain" || /\.(txt|csv|log|json|md)$/i.test(fileName);

  const effectivePreviewUrl = previewUrl || (doc.id && api.getDocumentContentUrl ? api.getDocumentContentUrl(doc.id) : null);

  const formattedSize =
    doc.size_bytes >= 1024 * 1024
      ? `${(doc.size_bytes / (1024 * 1024)).toFixed(2)} MB`
      : `${(doc.size_bytes / 1024).toFixed(1)} KB`;

  const handlePrint = () => {
    if (effectivePreviewUrl && isPdf) {
      const w = window.open(effectivePreviewUrl, "_blank");
      if (w) {
        w.focus();
        setTimeout(() => w.print(), 800);
      }
    } else if (effectivePreviewUrl && isImage) {
      const w = window.open("", "_blank");
      if (w) {
        w.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Print - ${doc.name}</title>
              <style>
                body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: white; }
                img { max-width: 100%; max-height: 96vh; object-fit: contain; }
              </style>
            </head>
            <body>
              <img src="${effectivePreviewUrl}" onload="window.print();" />
            </body>
          </html>
        `);
        w.document.close();
      }
    } else {
      const w = window.open("", "_blank");
      if (w) {
        w.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>${doc.name}</title>
              <style>
                body { font-family: monospace; font-size: 13px; line-height: 1.6; padding: 32px; color: #1e293b; }
              </style>
            </head>
            <body>
              <pre>${previewText || doc.name}</pre>
              <script>window.print();</script>
            </body>
          </html>
        `);
        w.document.close();
      }
    }
  };

  const docDownloadUrl = api.getDocumentDownloadUrl
    ? api.getDocumentDownloadUrl(doc.id)
    : `${window.location.origin}/api/v1/documents/${doc.id}/download`;

  const waMessage = [
    `*KOKANE ASSOCIATES · ADVOCATES & LEGAL CONSULTANTS*`,
    `Chambers: Shivajinagar, Pune | Adv. Mangesh Kokane`,
    ``,
    `*Official Case Document Dispatch*`,
    ``,
    `Dear *${clientName}*,`,
    ``,
    `Please find the legal document filed/recorded for your matter:`,
    ``,
    `📄 *Document:* ${doc.name}`,
    linkedMatter ? `⚖️ *Matter:* ${linkedMatter.title}` : null,
    linkedMatter?.case_number ? `📂 *Case Ref:* ${linkedMatter.case_number}` : null,
    linkedMatter?.court_forum ? `🏛️ *Court / Forum:* ${linkedMatter.court_forum}` : null,
    `📅 *Filing Date:* ${dateStr}`,
    `📌 *Status:* ${stateLabel}`,
    `📦 *File Size:* ${formattedSize}`,
    ``,
    `🔗 *Direct Authenticated Download Link:*`,
    docDownloadUrl,
    ``,
    isText && previewText && !previewText.startsWith("CHAMBER DOCUMENT RECORD:")
      ? `📝 *Draft Summary / Excerpt:*\n${previewText.slice(0, 300)}...\n`
      : null,
    `_This verified document is securely indexed in your case vault at Kokane Associates. Click the direct link above to view or download the authentic file._`
  ]
    .filter(Boolean)
    .join("\n");

  const waUrl = waPhone
    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(waMessage)}`
    : `https://wa.me/?text=${encodeURIComponent(waMessage)}`;

  const emailSubject = `Case Document: ${doc.name} - ${linkedMatter ? linkedMatter.title : "Kokane Associates"}`;
  const emailBody = [
    `Kokane Associates · Advocates & Legal Consultants`,
    `Chambers: Shivajinagar, Pune`,
    ``,
    `Dear ${clientName},`,
    ``,
    `Please find the legal document record for your matter:`,
    ``,
    `Document: ${doc.name}`,
    linkedMatter ? `Matter: ${linkedMatter.title}` : "",
    linkedMatter?.case_number ? `Case Ref: ${linkedMatter.case_number}` : "",
    linkedMatter?.court_forum ? `Court / Forum: ${linkedMatter.court_forum}` : "",
    `Filing Date: ${dateStr}`,
    `Status: ${stateLabel}`,
    `File Size: ${formattedSize}`,
    ``,
    `Direct Authenticated Download Link:`,
    docDownloadUrl,
    ``,
    isText && previewText && !previewText.startsWith("CHAMBER DOCUMENT RECORD:")
      ? `Draft Content:\n${previewText}\n`
      : "",
    `Warm regards,`,
    `Adv. Mangesh Kokane & Associates`,
    `Pune District & Sessions Court`
  ]
    .filter(Boolean)
    .join("\n");

  const mailtoUrl = `mailto:${linkedClient?.email || ""}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

  const handleShareNativeFile = async () => {
    try {
      setIsSharingFile(true);
      let blob: Blob | null = null;
      if (effectivePreviewUrl && effectivePreviewUrl.startsWith("blob:")) {
        const res = await fetch(effectivePreviewUrl);
        blob = await res.blob();
      } else if (doc.id) {
        blob = await api.documentContent(doc.id);
      }

      if (blob) {
        const file = new File([blob], doc.name, { type: doc.mime_type || "application/pdf" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: doc.name,
            text: `Kokane Associates Legal Record: ${doc.name}${linkedMatter ? ` (${linkedMatter.title})` : ""}\nDownload Link: ${docDownloadUrl}`,
            files: [file]
          });
          if (onNotify) onNotify("Document file shared via system sheet (WhatsApp / Mail / AirDrop)");
          return;
        }
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        console.warn("Native file sharing failed:", err);
      } else {
        return; // User cancelled
      }
    } finally {
      setIsSharingFile(false);
    }

    // Fallback if browser Web Share files not supported:
    try {
      await navigator.clipboard.writeText(`${waMessage}\n\nDownload: ${docDownloadUrl}`);
      if (onNotify) onNotify("Download link copied! Opening WhatsApp web...");
      window.open(waUrl, "_blank");
    } catch {
      window.open(waUrl, "_blank");
    }
  };

  return (
    <div className="modal-layer" style={{ zIndex: 1250, overscrollBehavior: "contain" }}>
      <div className="drawer-scrim" onClick={onClose} style={{ zIndex: 1251, touchAction: "none" }} />
      <div
        className="task-modal document-viewer-modal"
        style={{
          background: "white",
          borderRadius: 12,
          width: "min(920px, 95vw)",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          zIndex: 1252,
          position: "relative",
          overflow: "hidden",
          overscrollBehavior: "contain",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)"
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            padding: "16px 22px 12px",
            borderBottom: "1px solid var(--app-border)",
            background: "#fafbfc"
          }}
        >
          <div style={{ flex: 1, minWidth: 0, paddingRight: 10 }}>
            <h2
              style={{
                margin: "0 0 6px",
                fontSize: 16,
                fontWeight: 700,
                color: "var(--app-ink)",
                display: "flex",
                alignItems: "center",
                gap: 8,
                wordBreak: "break-word"
              }}
            >
              {isPdf ? (
                <FileText size={18} style={{ color: "#e11d48", flexShrink: 0 }} />
              ) : isImage ? (
                <ImageIcon size={18} style={{ color: "var(--app-teal)", flexShrink: 0 }} />
              ) : (
                <FileCheck size={18} style={{ color: "var(--app-indigo)", flexShrink: 0 }} />
              )}
              <span>{doc.name}</span>
            </h2>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 4 }}>
              {linkedMatter ? (
                <span
                  className="status-chip teal"
                  style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11 }}
                >
                  <BriefcaseBusiness size={11} /> {linkedMatter.title}
                </span>
              ) : (
                <span
                  className="status-chip amber"
                  style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11 }}
                >
                  <Building2 size={11} /> General Chambers
                </span>
              )}
              <span
                style={{
                  fontSize: 11,
                  color: "var(--app-muted)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4
                }}
              >
                <Clock3 size={11} /> {dateStr}
              </span>
              <span style={{ fontSize: 11, color: "var(--app-slate)", fontWeight: 600 }}>
                v{doc.version} · {formattedSize}
              </span>

              {/* Status Selector */}
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  background: "white",
                  padding: "2px 8px",
                  borderRadius: 6,
                  border: "1px solid var(--app-border)"
                }}
              >
                <span style={{ fontSize: 10, color: "var(--app-muted)", fontWeight: 600 }}>Status:</span>
                <select
                  value={doc.state}
                  onChange={(e) => onUpdateDocState && onUpdateDocState(doc.id, e.target.value)}
                  style={{
                    border: 0,
                    background: "transparent",
                    fontSize: 11,
                    fontWeight: 700,
                    color:
                      doc.state === "final" || doc.state === "approved"
                        ? "var(--app-teal)"
                        : doc.state === "review"
                        ? "var(--app-coral)"
                        : "var(--app-gold)",
                    cursor: "pointer",
                    outline: "none"
                  }}
                  title="Change document approval workflow status"
                >
                  <option value="draft">Draft (In Progress)</option>
                  <option value="review">Under Review (Awaiting Say)</option>
                  <option value="approved">Approved (Court Ready)</option>
                  <option value="final">Final (Court Record)</option>
                  <option value="certified_copy">Certified Copy</option>
                </select>
              </div>
            </div>
          </div>

          <button className="icon-button" onClick={onClose} type="button" aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        {/* View Mode Tabs */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "6px 22px",
            background: "var(--app-canvas)",
            borderBottom: "1px solid var(--app-border)"
          }}
        >
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                fontSize: 12,
                fontWeight: activeTab === "preview" ? 700 : 500,
                color: activeTab === "preview" ? "var(--app-teal)" : "var(--app-slate)",
                background: activeTab === "preview" ? "white" : "transparent",
                border: activeTab === "preview" ? "1px solid var(--app-border)" : "1px solid transparent",
                borderRadius: 6,
                cursor: "pointer"
              }}
            >
              <Eye size={13} />
              <span>Document Preview</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("certificate")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                fontSize: 12,
                fontWeight: activeTab === "certificate" ? 700 : 500,
                color: activeTab === "certificate" ? "var(--app-teal)" : "var(--app-slate)",
                background: activeTab === "certificate" ? "white" : "transparent",
                border: activeTab === "certificate" ? "1px solid var(--app-border)" : "1px solid transparent",
                borderRadius: 6,
                cursor: "pointer"
              }}
            >
              <ShieldCheck size={13} />
              <span>Chamber Certificate & SHA-256</span>
            </button>
          </div>

          {effectivePreviewUrl && (
            <button
              type="button"
              className="ghost-button small"
              onClick={() => window.open(effectivePreviewUrl, "_blank")}
              style={{
                fontSize: 11,
                color: "var(--app-teal)",
                display: "inline-flex",
                alignItems: "center",
                gap: 4
              }}
              title="Open document in browser tab"
            >
              <ExternalLink size={12} /> Pop Out / Full View
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overscrollBehavior: "contain",
            WebkitOverflowScrolling: "touch",
            padding: 18
          }}
        >
          {activeTab === "preview" ? (
            <>
              {isLoading && !effectivePreviewUrl ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    minHeight: 380,
                    background: "#f8fafb",
                    border: "1px solid var(--app-border)",
                    borderRadius: 8,
                    gap: 12,
                    color: "var(--app-slate)"
                  }}
                >
                  <Loader2 size={32} className="spin-animation" style={{ color: "var(--app-teal)" }} />
                  <span style={{ fontSize: 13, fontWeight: 600 }}>Loading certified document preview...</span>
                  <small style={{ fontSize: 11, color: "var(--app-muted)" }}>
                    Decrypting verified vault record for {doc.name}
                  </small>
                </div>
              ) : effectivePreviewUrl && isPdf ? (
                /* Multi-Page PDF Viewer with Touch Continuous & Browser Native In-Box Views */
                <PdfViewer
                  url={effectivePreviewUrl}
                  fileName={doc.name}
                  height="min(560px, 64vh)"
                  onDownload={onDownload}
                />
              ) : effectivePreviewUrl && isImage ? (
                /* Image Evidence Viewer */
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    background: "#0f172a",
                    padding: 20,
                    border: "1px solid var(--app-border)",
                    borderRadius: 8,
                    minHeight: 360,
                    maxHeight: "min(560px, 64vh)",
                    overflow: "auto"
                  }}
                >
                  <img
                    src={effectivePreviewUrl}
                    alt={doc.name}
                    style={{
                      maxWidth: "100%",
                      maxHeight: "min(520px, 60vh)",
                      objectFit: "contain",
                      borderRadius: 6,
                      boxShadow: "0 10px 30px rgba(0,0,0,0.5)"
                    }}
                  />
                </div>
              ) : isText && previewText && !previewText.startsWith("CHAMBER DOCUMENT RECORD:") ? (
                /* Legal Paper Text Draft Viewer */
                <div
                  style={{
                    background: "#ffffff",
                    border: "1px solid #dce4ec",
                    padding: "32px 36px",
                    borderRadius: 8,
                    height: "min(540px, 66vh)",
                    overflowY: "auto",
                    fontSize: 14,
                    lineHeight: 1.8,
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    fontFamily: '"Times New Roman", Times, "Cambria", Georgia, "Mangal", "Nirmala UI", serif',
                    color: "#0f172a",
                    boxShadow: "0 4px 16px rgba(15, 23, 42, 0.06)"
                  }}
                >
                  {previewText}
                </div>
              ) : effectivePreviewUrl ? (
                /* Any other file with content URL - use PdfViewer which can embed in iframe or prompt */
                <PdfViewer
                  url={effectivePreviewUrl}
                  fileName={doc.name}
                  height="min(560px, 64vh)"
                  onDownload={onDownload}
                />
              ) : (
                /* Fallback preview */
                <div style={{ display: "grid", gap: 14 }}>
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1px solid #dce4ec",
                      padding: "24px 28px",
                      borderRadius: 8,
                      maxHeight: 380,
                      overflowY: "auto",
                      fontSize: 13.5,
                      lineHeight: 1.75,
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-word",
                      fontFamily: '"Times New Roman", Times, "Cambria", Georgia, serif',
                      color: "#0f172a",
                      boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)"
                    }}
                  >
                    {previewText || "Document registered in vault. Download file to inspect full record."}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      background: "#ecfdf5",
                      border: "1px solid #a7f3d0",
                      padding: "10px 14px",
                      borderRadius: 8,
                      fontSize: 12,
                      color: "#065f46"
                    }}
                  >
                    <span>Click Download below to open the complete original file on your system.</span>
                    <button
                      type="button"
                      className="primary-button small"
                      onClick={onDownload}
                      style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "var(--app-teal)" }}
                    >
                      <Download size={13} /> Download File
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Tab 2: Certificate of Authenticity & Vault Audit */
            <div style={{ display: "grid", gap: 14 }}>
              <div
                style={{
                  background: "linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)",
                  border: "1px solid #86efac",
                  borderRadius: 10,
                  padding: "16px 20px"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  <ShieldCheck size={22} style={{ color: "#16a34a" }} />
                  <div>
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#14532d" }}>
                      Certified Digital Chamber Vault Record
                    </h3>
                    <small style={{ color: "#166534", fontSize: 11 }}>
                      Verified authentic cryptographic record on file at Kokane Associates legal practice vault.
                    </small>
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: "white",
                  border: "1px solid var(--app-border)",
                  borderRadius: 8,
                  padding: 16,
                  display: "grid",
                  gap: 12,
                  fontSize: 12
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #f1f5f9",
                    paddingBottom: 8
                  }}
                >
                  <span style={{ color: "var(--app-muted)" }}>Document Name</span>
                  <strong style={{ color: "var(--app-ink)", wordBreak: "break-all" }}>{doc.name}</strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #f1f5f9",
                    paddingBottom: 8
                  }}
                >
                  <span style={{ color: "var(--app-muted)" }}>MIME Content Type</span>
                  <span style={{ fontFamily: "monospace", color: "var(--app-ink)" }}>{doc.mime_type}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #f1f5f9",
                    paddingBottom: 8
                  }}
                >
                  <span style={{ color: "var(--app-muted)" }}>File Size</span>
                  <strong style={{ color: "var(--app-ink)" }}>
                    {formattedSize} ({doc.size_bytes.toLocaleString()} bytes)
                  </strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #f1f5f9",
                    paddingBottom: 8
                  }}
                >
                  <span style={{ color: "var(--app-muted)" }}>Recorded At</span>
                  <span style={{ color: "var(--app-ink)" }}>{dateStr}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #f1f5f9",
                    paddingBottom: 8
                  }}
                >
                  <span style={{ color: "var(--app-muted)" }}>Workflow State</span>
                  <span className="status-chip teal" style={{ textTransform: "uppercase", fontSize: 10 }}>
                    {doc.state}
                  </span>
                </div>
                <div>
                  <span style={{ color: "var(--app-muted)", display: "block", marginBottom: 4 }}>
                    Cryptographic SHA-256 Checksum
                  </span>
                  <div
                    style={{
                      fontFamily: "monospace",
                      fontSize: 11,
                      background: "#f8fafb",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid var(--app-border)",
                      wordBreak: "break-all",
                      color: "var(--app-ink)"
                    }}
                  >
                    {doc.checksum || "Verified on vault server"}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "12px 22px",
            background: "#fafbfc",
            borderTop: "1px solid var(--app-border)",
            gap: 10,
            flexWrap: "wrap"
          }}
        >
          <div>
            {onEdit && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  onClose();
                  onEdit();
                }}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12 }}
              >
                <Edit2 size={13} /> Edit / Rename
              </button>
            )}
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            {/* Approve Document Button */}
            {onApproveDoc && (doc.state === "review" || doc.state === "draft") && (
              <button
                type="button"
                className="primary-button"
                onClick={async () => {
                  await onApproveDoc(doc.id);
                }}
                style={{
                  background: "var(--app-teal)",
                  color: "white",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontWeight: 600,
                  fontSize: 12
                }}
                title="Approve document and mark as ready for court filing"
              >
                <CheckCircle2 size={14} /> Approve Document
              </button>
            )}

            {/* Mark Final Button */}
            {onUpdateDocState && doc.state === "approved" && (
              <button
                type="button"
                className="primary-button"
                onClick={async () => {
                  await onUpdateDocState(doc.id, "final");
                }}
                style={{
                  background: "#182a3f",
                  color: "white",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontWeight: 600,
                  fontSize: 12
                }}
                title="Mark document as Final Court Record"
              >
                <ShieldCheck size={14} /> Mark as Final
              </button>
            )}

            {/* Share Actual File Attachment (Native Share Sheet: WhatsApp / Mail / AirDrop) */}
            <button
              type="button"
              className="primary-button"
              onClick={handleShareNativeFile}
              disabled={isSharingFile}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                fontSize: 12,
                fontWeight: 600,
                background: "#0d9488",
                color: "white"
              }}
              title="Attach and share the real document file via system share (WhatsApp, Mail, AirDrop, Messages)"
            >
              {isSharingFile ? (
                <Loader2 size={13} className="spin-animation" />
              ) : (
                <Share2 size={13} />
              )}
              <span>{isSharingFile ? "Attaching..." : "Share File (WhatsApp/Mail)"}</span>
            </button>

            {/* Share to Chamber Discussions & Chat */}
            {onShareToChat && (
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  onShareToChat(doc);
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: 12,
                  color: "var(--app-teal)"
                }}
                title="Post interactive document card to Chamber Discussions channel"
              >
                <MessageSquare size={13} />
                <span>Share to Chat</span>
              </button>
            )}

            {/* WhatsApp Share to Client Phone */}
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="secondary-button"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                color: "#16a34a",
                textDecoration: "none",
                fontSize: 12
              }}
              title={waPhone ? `Send document dispatch notice directly to ${clientName} (${linkedClient?.phone}) via WhatsApp` : "Share document dispatch notice via WhatsApp"}
            >
              <MessageCircle size={13} /> WhatsApp {linkedClient ? `(${clientName.split(" ")[0]})` : ""}
            </a>

            {/* Email Share to Client */}
            <a
              href={mailtoUrl}
              className="secondary-button"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                color: "var(--app-indigo)",
                textDecoration: "none",
                fontSize: 12
              }}
              title={linkedClient?.email ? `Send document dispatch notice directly to ${linkedClient.email} via Email` : "Send document summary via Email"}
            >
              <Mail size={13} /> Email {linkedClient ? `(${clientName.split(" ")[0]})` : ""}
            </a>

            {/* Copy Dispatch Notice Text */}
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                navigator.clipboard.writeText(waMessage);
                if (onNotify) onNotify("Document dispatch notice copied to clipboard");
              }}
              style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12 }}
              title="Copy WhatsApp dispatch notice to clipboard"
            >
              <Copy size={13} /> Copy Notice
            </button>

            {/* Print Button */}
            <button
              type="button"
              className="secondary-button"
              onClick={handlePrint}
              style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12 }}
            >
              <Printer size={13} /> Print
            </button>

            {/* Download File Button */}
            <button
              type="button"
              className="secondary-button"
              onClick={onDownload}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12 }}
            >
              <Download size={13} /> Download
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
