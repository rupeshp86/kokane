import React, { useState } from "react";
import { Check, FileText, ScrollText, UploadCloud, X } from "lucide-react";
import type { StandardLegalFormat } from "../../types/practice";

interface UploadFormatModalProps {
  onClose: () => void;
  onSave: (format: StandardLegalFormat) => void;
}

const CATEGORIES = [
  "Chamber Uploads",
  "Litigation & Civil",
  "Criminal & Bail",
  "Land & Revenue",
  "Property & Conveyancing",
  "Notices & Affidavits"
] as const;

export function UploadFormatModal({ onClose, onSave }: UploadFormatModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [fileData, setFileData] = useState<string>("");
  const [templateText, setTemplateText] = useState<string>("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("Chamber Uploads");
  const [isDragOver, setIsDragOver] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileChange = (f: File | null) => {
    if (!f) return;
    setFile(f);
    setIsProcessing(true);

    const fileNameWithoutExt = f.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ").trim();
    if (!title.trim()) {
      setTitle(fileNameWithoutExt);
    }

    // 1. Read file as Data URL (Base64) to support 100% exact "Download As-Is" and PDF embedding
    const dataUrlReader = new FileReader();
    dataUrlReader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        setFileData(result);
      }
      setIsProcessing(false);
    };
    dataUrlReader.onerror = () => setIsProcessing(false);
    dataUrlReader.readAsDataURL(f);

    // 2. If it's a plain text file, also extract text for direct preview
    if (f.type === "text/plain" || f.name.toLowerCase().endsWith(".txt")) {
      const textReader = new FileReader();
      textReader.onload = (e) => {
        const text = e.target?.result as string;
        if (text) {
          setTemplateText(text);
        }
      };
      textReader.readAsText(f);
    } else {
      // For Word (.docx) or PDF (.pdf), provide a clean reference preview
      setTemplateText(
        `[CHAMBER STANDARD FORMAT: ${f.name}]\n\n` +
        `File Name: ${f.name}\n` +
        `File Size: ${(f.size / 1024).toFixed(1)} KB\n` +
        `File Type: ${f.type || f.name.split(".").pop()?.toUpperCase() || "Standard Format"}\n` +
        `Uploaded: ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}\n\n` +
        `This standard court format file is stored as-is in your chamber library. Click "Download" to open and edit directly in Microsoft Word or your PDF editor.`
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);

    if (!file && !fileData) {
      return;
    }

    const finalTitle = title.trim() || (file ? file.name.replace(/\.[^/.]+$/, "") : "Standard Format");

    const newFormat: StandardLegalFormat = {
      id: `custom_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: finalTitle,
      category,
      statute: "Chamber Standard Format",
      forum: "District & Sessions Court / High Court",
      description: `Uploaded format: ${file?.name || finalTitle} (${file ? (file.size / 1024).toFixed(1) + " KB" : "Format"})`,
      templateText: templateText || `[Format: ${finalTitle}]`,
      isCustom: true,
      uploadedAt: new Date().toISOString(),
      fileName: file?.name || `${finalTitle}.docx`,
      fileData: fileData || undefined,
      fileSize: file?.size || undefined,
      mimeType: file?.type || undefined
    };

    onSave(newFormat);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="modal-layer" style={{ zIndex: 1250 }}>
      <div className="drawer-scrim" onClick={onClose} style={{ zIndex: 1251 }} />
      <div
        className="task-modal upload-format-modal"
        style={{
          background: "white",
          borderRadius: 14,
          width: "min(520px, 94%)",
          zIndex: 1252,
          position: "relative",
          maxHeight: "calc(100vh - 40px)",
          overflowY: "auto",
          boxShadow: "0 20px 40px rgba(15, 23, 42, 0.22)"
        }}
      >
        {/* MODAL HEADER */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 22px", borderBottom: "1px solid var(--app-border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: "var(--app-teal-soft, #f0fdf9)", display: "grid", placeItems: "center" }}>
              <ScrollText size={18} style={{ color: "var(--app-teal)" }} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 16, color: "var(--app-ink)", fontWeight: 700 }}>
                Upload Standard Format
              </h2>
              <small style={{ color: "var(--app-muted)", fontSize: 11 }}>
                Upload a court format, pleading, or template to download and preview anytime
              </small>
            </div>
          </div>
          <button className="icon-button" onClick={onClose} title="Close"><X size={16} /></button>
        </div>

        {/* MODAL FORM */}
        <form onSubmit={handleSubmit} style={{ padding: "20px 22px", display: "grid", gap: 16 }}>
          {/* FILE UPLOAD DROPZONE */}
          <div>
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "var(--app-ink)", marginBottom: 6 }}>
              Select File (.docx, .doc, .pdf, .txt) <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleFileChange(e.dataTransfer.files[0]);
                }
              }}
              onClick={() => document.getElementById("standard-format-file-input")?.click()}
              style={{
                border: attemptedSubmit && !file ? "2px dashed #ef4444" : isDragOver ? "2px dashed var(--app-teal)" : "2px dashed #cbd5e1",
                borderRadius: 10,
                padding: "24px 16px",
                textAlign: "center",
                background: isDragOver ? "#f0fdf9" : file ? "#f8fafc" : "#fafafa",
                cursor: "pointer",
                transition: "all 0.15s ease"
              }}
            >
              <input
                id="standard-format-file-input"
                type="file"
                accept=".docx,.doc,.pdf,.txt,.rtf"
                style={{ display: "none" }}
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileChange(e.target.files[0]);
                  }
                }}
              />
              {file ? (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 8, background: "#e0f2fe", color: "#0284c7", display: "grid", placeItems: "center" }}>
                    <FileText size={22} />
                  </div>
                  <div style={{ textAlign: "left" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "var(--app-ink)", wordBreak: "break-all" }}>
                      {file.name}
                    </div>
                    <small style={{ fontSize: 11, color: "var(--app-muted)" }}>
                      {formatFileSize(file.size)} · Click to choose different file
                    </small>
                  </div>
                </div>
              ) : (
                <>
                  <UploadCloud size={32} style={{ color: "var(--app-teal)", margin: "0 auto 8px" }} />
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--app-ink)" }}>
                    Click to browse or drag & drop file
                  </div>
                  <small style={{ fontSize: 11, color: "var(--app-muted)", display: "block", marginTop: 4 }}>
                    Supports Word (.docx, .doc), PDF (.pdf), and Text (.txt)
                  </small>
                </>
              )}
            </div>
            {attemptedSubmit && !file && (
              <small style={{ color: "#dc2626", fontSize: 10.5, marginTop: 4, display: "block" }}>
                Please select a file to upload
              </small>
            )}
          </div>

          {/* FORMAT TITLE */}
          <div>
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "var(--app-ink)", marginBottom: 5 }}>
              Format Title / Display Name <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Regular Bail Application under Section 439 CrPC"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ width: "100%", fontSize: 12.5, padding: "8px 12px", borderRadius: 8 }}
            />
            {attemptedSubmit && !title.trim() && (
              <small style={{ color: "#dc2626", fontSize: 10.5, marginTop: 4, display: "block" }}>
                Format title is required
              </small>
            )}
          </div>

          {/* PRACTICE CATEGORY */}
          <div>
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "var(--app-ink)", marginBottom: 5 }}>
              Category
            </label>
            <select
              className="input-field"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{ width: "100%", fontSize: 12.5, padding: "8px 12px", borderRadius: 8 }}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* ACTION BUTTONS */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6, borderTop: "1px solid #e2e8f0", paddingTop: 14 }}>
            <button type="button" className="secondary-button" onClick={onClose} disabled={isProcessing}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              disabled={isProcessing}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <UploadCloud size={15} />
              <span>{isProcessing ? "Processing..." : "Upload Format"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
