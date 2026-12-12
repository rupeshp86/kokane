import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BriefcaseBusiness, Building2, Calendar, Check, CheckCircle2, Clock3, Copy, Download, Edit2, Eye, FileText, Filter, Plus, Printer, ScrollText, Search, Trash2, UploadCloud, X } from "lucide-react";
import type { ApiClient, ApiDocument, ApiMatter, ApiUser } from "../../lib/api";
import { STANDARD_LEGAL_FORMATS } from "../../constants/standardFormats";
import type { StandardLegalFormat } from "../../types/practice";
import { PaginationBar, SearchableSelect, PdfViewer, type SearchableOption } from "../common";
import { UploadFormatModal } from "../modals/UploadFormatModal";
import { idbGetAllCustomFormats, idbSaveCustomFormat, idbDeleteCustomFormat } from "../../lib/customFormatsStorage";

export function DocumentsView({
  defaultTab = "vault",
  documents,
  matters,
  clients,
  user,
  onUpload,
  onPreview,
  onDownload,
  onEditDoc,
  onDeleteDoc,
  onSaveTemplateAsDoc,
  onUpdateDocState,
  onApproveDoc,
  onNotify,
  onRequestConfirm
}: {
  defaultTab?: "vault" | "templates";
  documents: ApiDocument[];
  matters: ApiMatter[];
  clients?: ApiClient[];
  user?: ApiUser | null;
  onUpload: (matterId?: string) => void;
  onPreview: (doc: ApiDocument) => void;
  onDownload: (doc: ApiDocument) => void;
  onEditDoc?: (doc: ApiDocument) => void;
  onDeleteDoc?: (docId: string) => void;
  onSaveTemplateAsDoc?: (docName: string, content: string, matterId?: string) => void;
  onUpdateDocState?: (docId: string, newState: string) => Promise<void> | void;
  onApproveDoc?: (docId: string) => Promise<void> | void;
  onNotify: (msg: string) => void;
  onRequestConfirm?: (opts: { title: string; message: string; confirmText?: string; tone?: "danger" | "teal" | "amber"; onConfirm: () => void; }) => void;
}) {
  const [docTab, setDocTab] = useState<"vault" | "templates">(defaultTab);
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("All");
  const [matterFilter, setMatterFilter] = useState("All");
  const [docPage, setDocPage] = useState(1);
  const [docPageSize, setDocPageSize] = useState(8);

  const matterFilterOptions = useMemo<SearchableOption[]>(
    () => [
      {
        value: "All",
        label: "All Matters & Chambers",
        sublabel: `All ${matters.length} active matters`,
        badge: "All",
        badgeTone: "slate"
      },
      {
        value: "unlinked",
        label: "General Chambers (Unlinked)",
        sublabel: "Common chamber reference",
        badge: "Chambers",
        badgeTone: "teal"
      },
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

  // Standard Formats State & Custom Formats Storage
  const [customFormats, setCustomFormats] = useState<StandardLegalFormat[]>(() => {
    try {
      const saved = localStorage.getItem("kokane_custom_standard_formats");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Hydrate large custom formats from IndexedDB
  useEffect(() => {
    idbGetAllCustomFormats().then((idbFormats) => {
      if (idbFormats && idbFormats.length > 0) {
        setCustomFormats((prev) => {
          const prevMap = new Map(prev.map((f) => [f.id, f]));
          for (const f of idbFormats) {
            prevMap.set(f.id, f);
          }
          return Array.from(prevMap.values());
        });
      }
    });
  }, []);

  const allFormats = useMemo<StandardLegalFormat[]>(() => {
    return [...customFormats, ...STANDARD_LEGAL_FORMATS];
  }, [customFormats]);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(STANDARD_LEGAL_FORMATS[0].id);
  const [templateCategory, setTemplateCategory] = useState<string>("All");
  const [templateSearch, setTemplateSearch] = useState<string>("");
  const [mobileTemplateView, setMobileTemplateView] = useState<"picker" | "preview">("picker");
  const [templateLanguage, setTemplateLanguage] = useState<"en" | "mr">("en");
  const [showUploadFormatModal, setShowUploadFormatModal] = useState(false);
  const [copiedFormat, setCopiedFormat] = useState(false);
  const [renamingFormat, setRenamingFormat] = useState<StandardLegalFormat | null>(null);
  const [newFormatTitle, setNewFormatTitle] = useState("");
  const paperScrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll paper viewer to top whenever template or language changes
  useEffect(() => {
    if (paperScrollRef.current) {
      paperScrollRef.current.scrollTop = 0;
    }
  }, [selectedTemplateId, templateLanguage]);

  useEffect(() => {
    setDocTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    setDocPage(1);
  }, [stateFilter, matterFilter, search]);

  const filteredDocs = documents.filter((d) => {
    if (stateFilter !== "All" && d.state !== stateFilter) return false;
    if (matterFilter === "unlinked" && d.matter_id !== null) return false;
    if (matterFilter !== "All" && matterFilter !== "unlinked" && d.matter_id !== matterFilter) return false;
    if (search && !d.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totalDocPages = Math.max(1, Math.ceil(filteredDocs.length / docPageSize));
  const currentDocPage = Math.min(docPage, totalDocPages);
  const pagedDocs = filteredDocs.slice((currentDocPage - 1) * docPageSize, currentDocPage * docPageSize);

  const filteredTemplates = allFormats.filter((t) => {
    if (templateCategory === "Chamber Uploads") {
      if (!t.isCustom && t.category !== "Chamber Uploads") return false;
    } else if (templateCategory !== "All" && t.category !== templateCategory) {
      return false;
    }
    if (templateSearch.trim()) {
      const q = templateSearch.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        (t.titleMarathi && t.titleMarathi.toLowerCase().includes(q)) ||
        t.statute.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        (t.forum && t.forum.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const activeTemplate = allFormats.find((t) => t.id === selectedTemplateId) || allFormats[0] || STANDARD_LEGAL_FORMATS[0];

  const handleSaveCustomFormat = async (newFmt: StandardLegalFormat) => {
    const updated = [newFmt, ...customFormats];
    setCustomFormats(updated);
    await idbSaveCustomFormat(newFmt);
    try {
      // Keep lightweight metadata in localStorage
      const metaOnly = updated.map((f) => (f.fileSize && f.fileSize > 500000 ? { ...f, fileData: undefined } : f));
      localStorage.setItem("kokane_custom_standard_formats", JSON.stringify(metaOnly));
    } catch {
      // ignore
    }
    setSelectedTemplateId(newFmt.id);
    setShowUploadFormatModal(false);
    setMobileTemplateView("preview");
    onNotify(`Standard format "${newFmt.title}" uploaded and added to library!`);
  };

  const handleDeleteCustomFormat = (formatId: string) => {
    const target = customFormats.find((f) => f.id === formatId);
    const doDelete = async () => {
      const updated = customFormats.filter((f) => f.id !== formatId);
      setCustomFormats(updated);
      await idbDeleteCustomFormat(formatId);
      try {
        const metaOnly = updated.map((f) => (f.fileSize && f.fileSize > 500000 ? { ...f, fileData: undefined } : f));
        localStorage.setItem("kokane_custom_standard_formats", JSON.stringify(metaOnly));
      } catch {
        // ignore
      }
      if (selectedTemplateId === formatId) {
        setSelectedTemplateId(STANDARD_LEGAL_FORMATS[0].id);
      }
      onNotify(`Deleted custom format "${target?.title || "Format"}"`);
    };

    if (onRequestConfirm) {
      onRequestConfirm({
        title: "Delete Standard Format?",
        message: `Are you sure you want to remove "${target?.title || "this format"}" from your chamber library?`,
        confirmText: "Delete format",
        tone: "danger",
        onConfirm: doDelete
      });
    } else {
      doDelete();
    }
  };

  const handleCopyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(templateContent);
      setCopiedFormat(true);
      setTimeout(() => setCopiedFormat(false), 2000);
      onNotify("Copied standard format to clipboard!");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = templateContent;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopiedFormat(true);
      setTimeout(() => setCopiedFormat(false), 2000);
      onNotify("Copied standard format to clipboard!");
    }
  };

  const handlePrintFormat = () => {
    if (activeTemplate.fileData && (activeTemplate.mimeType === "application/pdf" || activeTemplate.fileName?.toLowerCase().endsWith(".pdf"))) {
      let printUrl = activeTemplate.fileData;
      if (activeTemplate.fileData.startsWith("data:")) {
        try {
          const commaIdx = activeTemplate.fileData.indexOf(",");
          const rawData = activeTemplate.fileData.slice(commaIdx + 1);
          const binaryStr = atob(rawData);
          const bytes = new Uint8Array(binaryStr.length);
          for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: "application/pdf" });
          printUrl = URL.createObjectURL(blob);
        } catch {
          printUrl = activeTemplate.fileData;
        }
      }
      const w = window.open(printUrl, "_blank");
      if (w) {
        w.focus();
        setTimeout(() => w.print(), 800);
      }
      return;
    }
    window.print();
  };

  // Standard legal format content with clean, standard court drafting placeholders
  const templateContent = useMemo(() => {
    const isMarathi = templateLanguage === "mr";
    let text = isMarathi && activeTemplate.templateTextMarathi ? activeTemplate.templateTextMarathi : activeTemplate.templateText;

    const courtForum = isMarathi ? "[मेहरबान न्यायालय / प्राधिकरणाचे नाव]" : "[COURT / AUTHORITY FORUM]";
    const caseNo = isMarathi ? "______ / २०२६" : "______ / 2026";
    const clientName = isMarathi ? "[पक्षकार / अर्जदाराचे नाव]" : "[CLIENT / APPLICANT / LITIGANT NAME]";
    const opponentName = isMarathi ? "[सामाईकदार / प्रतिवादीचे नाव]" : "[OPPONENT / ADVERSE PARTY NAME]";
    const clientAddress = isMarathi ? "[पत्ता, पुणे]" : "[CLIENT ADDRESS, PUNE]";
    const opponentAddress = isMarathi ? "[प्रतिवादी पत्ता, पुणे]" : "[OPPONENT ADDRESS, PUNE]";
    const dateStr = isMarathi ? "____ / ____ / २०२६" : "____ / ____ / 2026";
    const surveyGat = isMarathi ? "[सर्व्हे क्र. / गट क्र. / सी.टी.एस. क्र.]" : "[SURVEY / GAT / CTS NO.]";
    const villageTaluka = isMarathi ? "[गाव / तालुका / जिल्हा]" : "[VILLAGE / TALUKA / DISTRICT]";
    const policeStation = isMarathi ? "[पोलीस ठाण्याचे नाव]" : "[POLICE STATION NAME]";
    const firNo = isMarathi ? "[गुन्हा / एफआयआर क्र.]" : "[CRIME / FIR NO.]";
    const penalSections = isMarathi ? "[कलमे भा.दं.सं. / बी.एन.एस.]" : "[PENAL SECTIONS / IPC / BNS]";
    const claimAmt = isMarathi ? "[दाव्याचे मूल्यांकन / रक्कम]" : "[CLAIM / DISPUTE VALUATION AMOUNT]";
    const ferfarNo = isMarathi ? "[फेरफार नोंद क्र.]" : "[MUTATION ENTRY / FERFAR NO.]";

    text = text.replace(/{COURT_FORUM}/g, courtForum);
    text = text.replace(/{CASE_NO}/g, caseNo);
    text = text.replace(/{CLIENT_NAME}/g, clientName);
    text = text.replace(/{OPPONENT_NAME}/g, opponentName);
    text = text.replace(/{CLIENT_ADDRESS}/g, clientAddress);
    text = text.replace(/{OPPONENT_ADDRESS}/g, opponentAddress);
    text = text.replace(/{DATE}/g, dateStr);
    text = text.replace(/{SURVEY_GAT_NO}/g, surveyGat);
    text = text.replace(/{VILLAGE_TALUKA}/g, villageTaluka);
    text = text.replace(/{POLICE_STATION}/g, policeStation);
    text = text.replace(/{FIR_NUMBER}/g, firNo);
    text = text.replace(/{PENAL_SECTIONS}/g, penalSections);
    text = text.replace(/{CLAIM_AMOUNT}/g, claimAmt);
    text = text.replace(/{FERFAR_NO}/g, ferfarNo);
    return text;
  }, [activeTemplate, templateLanguage]);

  const handleOpenRename = (format: StandardLegalFormat, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setRenamingFormat(format);
    setNewFormatTitle(format.title);
  };

  const handleSaveRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingFormat || !newFormatTitle.trim()) return;
    const trimmed = newFormatTitle.trim();
    const updatedFmt = { ...renamingFormat, title: trimmed };
    const updated = customFormats.map((f) => (f.id === renamingFormat.id ? updatedFmt : f));
    setCustomFormats(updated);
    await idbSaveCustomFormat(updatedFmt);
    try {
      const metaOnly = updated.map((f) => (f.fileSize && f.fileSize > 500000 ? { ...f, fileData: undefined } : f));
      localStorage.setItem("kokane_custom_standard_formats", JSON.stringify(metaOnly));
    } catch (err) {
      console.error("Failed to update custom formats in localStorage", err);
    }
    setRenamingFormat(null);
    if (onNotify) {
      onNotify(`Standard format renamed to "${trimmed}"`);
    }
  };

  const handleDownloadFormat = (formatType: "as-is" | "docx" | "txt" = "docx") => {
    // If the template has original uploaded fileData and user requests "as-is" or it's a custom uploaded file:
    if (activeTemplate.fileData && (formatType === "as-is" || activeTemplate.isCustom)) {
      let downloadUrl = activeTemplate.fileData;
      let shouldRevoke = false;
      if (activeTemplate.fileData.startsWith("data:")) {
        try {
          const commaIdx = activeTemplate.fileData.indexOf(",");
          const rawData = activeTemplate.fileData.slice(commaIdx + 1);
          const binaryStr = atob(rawData);
          const bytes = new Uint8Array(binaryStr.length);
          for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: activeTemplate.mimeType || "application/pdf" });
          downloadUrl = URL.createObjectURL(blob);
          shouldRevoke = true;
        } catch {
          downloadUrl = activeTemplate.fileData;
        }
      }
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = activeTemplate.fileName || `${activeTemplate.title}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (shouldRevoke) {
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      }
      if (onNotify) {
        onNotify(`Downloaded "${activeTemplate.fileName || activeTemplate.title}" as is`);
      }
      return;
    }

    const isMarathi = templateLanguage === "mr";
    const baseTitle = isMarathi && activeTemplate.titleMarathi ? activeTemplate.titleMarathi : activeTemplate.title;
    const cleanFileName = `${baseTitle.replace(/[\/\\?%*:|"<>]/g, "_").slice(0, 48)} - Standard Blank Format.${formatType === "docx" ? "docx" : "txt"}`;
    const mimeType = formatType === "docx" ? "application/msword;charset=utf-8" : "text/plain;charset=utf-8";
    const blob = new Blob(["\ufeff", templateContent], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = cleanFileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
    if (onNotify) {
      onNotify(`Downloaded standard format "${baseTitle}" (${formatType.toUpperCase()})`);
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            {docTab === "vault"
              ? "DOCUMENTS & EVIDENCE · REPOSITORIES & FILES"
              : "CHAMBER TEMPLATES · COURT DRAFTING REPOSITORY"}
          </span>
          <h1>
            {docTab === "vault"
              ? "Documents & Evidence Vault"
              : "Standard Formats & Chamber Library"}
          </h1>
          <p>
            {docTab === "vault"
              ? "Orders, pleadings, affidavits, client attachments, and evidentiary records."
              : "Standard Indian court formats, pleadings, affidavits, and chamber drafting templates."}
          </p>
        </div>
        <div className="heading-actions">
          {docTab === "vault" ? (
            <button className="primary-button" onClick={() => onUpload()}>
              <UploadCloud size={16} /> Upload document
            </button>
          ) : (
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <button
                className="primary-button"
                onClick={() => setShowUploadFormatModal(true)}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <Plus size={16} /> Upload standard format
              </button>
              <button
                className="secondary-button"
                onClick={() => handleDownloadFormat("docx")}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <Download size={15} /> Download Word (.docx)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* TOP-LEVEL SUB-TABS */}
      <div style={{ display: "flex", gap: 10, margin: "16px 0 20px" }}>
        <button
          className={`sub-tab-btn ${docTab === "vault" ? "active" : ""}`}
          onClick={() => setDocTab("vault")}
          style={{
            padding: "9px 18px",
            borderRadius: 8,
            border: "1px solid",
            borderColor: docTab === "vault" ? "var(--app-teal)" : "var(--app-border)",
            background: docTab === "vault" ? "var(--app-teal-soft)" : "white",
            color: docTab === "vault" ? "var(--app-teal)" : "var(--app-slate)",
            fontWeight: 700,
            fontSize: 12,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 7
          }}
        >
          <FileText size={15} /> Case Documents Vault ({documents.length})
        </button>
        <button
          className={`sub-tab-btn ${docTab === "templates" ? "active" : ""}`}
          onClick={() => setDocTab("templates")}
          style={{
            padding: "9px 18px",
            borderRadius: 8,
            border: "1px solid",
            borderColor: docTab === "templates" ? "var(--app-teal)" : "var(--app-border)",
            background: docTab === "templates" ? "var(--app-teal-soft)" : "white",
            color: docTab === "templates" ? "var(--app-teal)" : "var(--app-slate)",
            fontWeight: 700,
            fontSize: 12,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 7
          }}
        >
          <ScrollText size={15} /> Standard Formats & Chamber Templates ({allFormats.length} Formats)
        </button>
      </div>

      {/* Directory Register Status Bar (Matches Clients, Matters, Finance) */}
      <div className="list-toolbar" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--app-ink)", letterSpacing: "-0.01em" }}>
            {docTab === "vault" ? "Document Vault Register" : "Chamber Standard Formats"}
          </span>
          <span className="badge" style={{ background: "var(--app-teal-soft)", color: "var(--app-teal)", fontSize: 11, fontWeight: 600 }}>
            {docTab === "vault" ? `${filteredDocs.length} ${filteredDocs.length === 1 ? "document" : "documents"}` : `${filteredTemplates.length} formats`}
          </span>
        </div>

        <div style={{ fontSize: 12, color: "var(--app-muted)" }}>
          {docTab === "vault"
            ? `Showing ${filteredDocs.length === 0 ? 0 : (currentDocPage - 1) * docPageSize + 1}–${Math.min(currentDocPage * docPageSize, filteredDocs.length)} of ${filteredDocs.length} registered documents`
            : `Showing ${filteredTemplates.length} standard legal formats`}
        </div>
      </div>

      {/* TAB 1: CASE DOCUMENTS VAULT */}
      {docTab === "vault" && (
        <section className="panel module-table-panel">
          <div className="list-toolbar">
            <div className="search-field" style={{ position: "relative" }}>
              <Search size={15} />
              <input
                placeholder="Search documents, orders, pleadings, affidavits…"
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
            <div className="filter-row" style={{ alignItems: "center" }}>
              <div style={{ minWidth: 220, maxWidth: 300, width: "100%" }}>
                <SearchableSelect
                  options={matterFilterOptions}
                  value={matterFilter}
                  onChange={setMatterFilter}
                  placeholder="Filter by matter..."
                  searchPlaceholder="Search 1,000s of matters by title, case no, forum..."
                  itemName="matters"
                  prefixIcon={<BriefcaseBusiness size={14} style={{ color: "var(--app-slate)", flexShrink: 0 }} />}
                  triggerStyle={{
                    minHeight: 33,
                    height: 33,
                    padding: "0 10px",
                    fontSize: 11.5,
                    borderRadius: 8,
                    borderColor: "var(--app-border)"
                  }}
                  popoverAlign="right"
                  popoverWidth={340}
                />
              </div>
              <label className="filter-select">
                <Filter size={14} />
                <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
                  <option value="All">All states</option>
                  <option value="review">Review</option>
                  <option value="approved">Approved</option>
                  <option value="final">Final</option>
                  <option value="draft">Draft</option>
                  <option value="certified_copy">Certified Copy</option>
                </select>
              </label>
            </div>
          </div>

          {/* ACTIVE FILTER INDICATOR & QUICK REMOVE BAR */}
          {(stateFilter !== "All" || matterFilter !== "All" || search.trim() !== "") && (
            <div className="task-active-filters-bar" style={{ margin: "0 0 16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", flex: 1, minWidth: 0 }}>
                <span className="task-filter-indicator-tag">
                  <Filter size={12} /> Active:
                </span>

                {matterFilter !== "All" && (
                  <span className="task-active-chip">
                    <span>
                      Matter: <strong>{matterFilter === "unlinked" ? "General Chambers" : matters.find((m) => m.id === matterFilter)?.title || matterFilter}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setMatterFilter("All")}
                      title="Remove matter filter"
                      className="task-active-chip-remove"
                    >
                      <X size={12} />
                    </button>
                  </span>
                )}

                {stateFilter !== "All" && (
                  <span className="task-active-chip">
                    <span>
                      State: <strong style={{ textTransform: "capitalize" }}>{stateFilter}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setStateFilter("All")}
                      title="Remove state filter"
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
                      title="Clear search"
                      className="task-active-chip-remove"
                    >
                      <X size={12} />
                    </button>
                  </span>
                )}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
                <span style={{ fontSize: 12, color: "var(--app-muted)", fontWeight: 500 }}>
                  Showing <strong>{filteredDocs.length}</strong> of {documents.length} documents
                </span>
                <button
                  type="button"
                  className="task-clear-all-link"
                  onClick={() => {
                    setSearch("");
                    setMatterFilter("All");
                    setStateFilter("All");
                  }}
                >
                  Reset all filters
                </button>
              </div>
            </div>
          )}

          <div className="table-scroll-wrapper">
            <div className="document-table">
              <div className="document-table-head">
                <span>Document</span>
                <span>Linked Matter</span>
                <span>Date & Author</span>
                <span>State</span>
                <span>File size</span>
                <span>Actions</span>
              </div>
            {filteredDocs.length === 0 ? (
              <div style={{ padding: 32, textAlign: "center", color: "var(--app-muted)" }}>
                <FileText size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                <div>No case documents matching current filters.</div>
                <button
                  className="primary-button small"
                  style={{ marginTop: 12, display: "inline-flex" }}
                  onClick={() => onUpload()}
                >
                  <UploadCloud size={14} /> Upload first document
                </button>
              </div>
            ) : (
              pagedDocs.map((doc) => {
                const linkedMatter = matters.find((m) => m.id === doc.matter_id);
                const isPdf = doc.name.toLowerCase().endsWith(".pdf") || doc.mime_type.includes("pdf");
                const isDoc = doc.name.toLowerCase().endsWith(".docx") || doc.name.toLowerCase().endsWith(".doc") || doc.mime_type.includes("word");
                const isImg = doc.mime_type.startsWith("image/");
                const iconColor = isPdf ? "coral" : isDoc ? "indigo" : isImg ? "gold" : "teal";

                const createdDate = new Date(doc.created_at);
                const dateStr = !isNaN(createdDate.getTime())
                  ? createdDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                  : "Today";
                const timeStr = !isNaN(createdDate.getTime())
                  ? createdDate.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
                  : "";

                return (
                  <div className="document-row" key={doc.id}>
                    <button className="document-name document-name-button" onClick={() => onPreview(doc)}>
                      <span className={`file-icon ${iconColor}`}><FileText size={16} /></span>
                      <span style={{ minWidth: 0, textAlign: "left" }}>
                        <strong title={doc.name} style={{ display: "block", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                          {doc.name}
                        </strong>
                        <small style={{ color: "var(--app-muted)" }}>
                          v{doc.version} · {doc.mime_type ? doc.mime_type.split("/")[1]?.toUpperCase() : "DOC"} · ID {doc.id.slice(0, 8)}
                        </small>
                      </span>
                    </button>
                    <div>
                      {linkedMatter ? (
                        <span
                          className="status-chip teal"
                          style={{
                            maxWidth: 160,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4
                          }}
                          title={`Linked Matter: ${linkedMatter.title}`}
                        >
                          <BriefcaseBusiness size={11} /> {linkedMatter.title}
                        </span>
                      ) : (
                        <span
                          className="status-chip amber"
                          style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                          title="Chamber-wide unlinked reference document"
                        >
                          <Building2 size={11} /> General Chambers
                        </span>
                      )}
                    </div>
                    <div style={{ display: "grid", gap: 2, fontSize: 11 }}>
                      <span style={{ fontWeight: 600, color: "var(--app-ink)", display: "flex", alignItems: "center", gap: 4 }}>
                        <Calendar size={11} style={{ color: "var(--app-muted)" }} /> {dateStr}
                      </span>
                      <span style={{ fontSize: 9, color: "var(--app-muted)", display: "flex", alignItems: "center", gap: 4 }}>
                        <Clock3 size={10} /> {timeStr} · {user?.full_name?.split(" ")[0] || "Advocate"}
                      </span>
                    </div>
                    <div className="document-state-col">
                      {/* Interactive Status Selector */}
                      <select
                        value={doc.state}
                        onChange={(e) => onUpdateDocState && onUpdateDocState(doc.id, e.target.value)}
                        className={`status-chip ${doc.state === "final" || doc.state === "approved" ? "teal" : doc.state === "review" ? "coral" : doc.state === "certified_copy" ? "indigo" : "amber"}`}
                        style={{
                          cursor: "pointer",
                          border: 0,
                          outline: "none",
                          fontWeight: 600,
                          fontSize: 11,
                          padding: "3px 8px",
                          borderRadius: 6,
                          maxWidth: 125,
                          width: "auto"
                        }}
                        title="Click to change document approval status"
                      >
                        <option value="draft">Draft</option>
                        <option value="review">Under Review</option>
                        <option value="approved">Approved</option>
                        <option value="final">Final</option>
                        <option value="certified_copy">Certified</option>
                      </select>
                    </div>
                    <span className="document-file-size" style={{ fontSize: 11, color: "var(--app-slate)", whiteSpace: "nowrap" }}>
                      {(doc.size_bytes / 1024).toFixed(1)} KB
                    </span>
                    <div className="row-actions">
                      {(doc.state === "review" || doc.state === "draft") && onApproveDoc && (
                        <button
                          className="more-button"
                          title="1-Click Approve Document"
                          style={{ color: "var(--app-teal)" }}
                          onClick={() => onApproveDoc(doc.id)}
                        >
                          <CheckCircle2 size={15} />
                        </button>
                      )}
                      <button className="more-button" title="Rename & Edit Details" onClick={() => onEditDoc?.(doc)}>
                        <Edit2 size={14} />
                      </button>
                      <button className="more-button" title="Preview Document" onClick={() => onPreview(doc)}>
                        <Eye size={14} />
                      </button>
                      <button className="more-button" title="Download File" onClick={() => onDownload(doc)}>
                        <Download size={14} />
                      </button>
                      <button
                        className="more-button danger"
                        title="Delete Document"
                        onClick={() => {
                          if (onRequestConfirm) {
                            onRequestConfirm({
                              title: "Delete Document",
                              message: `Are you sure you want to permanently delete "${doc.name}" from the vault?`,
                              confirmText: "Delete",
                              tone: "danger",
                              onConfirm: () => onDeleteDoc?.(doc.id)
                            });
                          } else {
                            onDeleteDoc?.(doc.id);
                          }
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
            </div>
          </div>

          <PaginationBar
            currentPage={currentDocPage}
            totalPages={totalDocPages}
            totalItems={filteredDocs.length}
            pageSize={docPageSize}
            onPageChange={setDocPage}
            onPageSizeChange={setDocPageSize}
            itemName="documents"
          />
        </section>
      )}

      {/* TAB 2: STANDARD FORMATS & CHAMBER TEMPLATES */}
      {docTab === "templates" && (
        <div className="templates-container-wrap">
          {/* Mobile Tab Switcher */}
          <div className="mobile-template-toggle">
            <button
              type="button"
              className={mobileTemplateView === "picker" ? "active" : ""}
              onClick={() => setMobileTemplateView("picker")}
            >
              <ScrollText size={14} /> Formats Library ({filteredTemplates.length})
            </button>
            <button
              type="button"
              className={mobileTemplateView === "preview" ? "active" : ""}
              onClick={() => setMobileTemplateView("preview")}
            >
              <FileText size={14} /> Live Draft Preview
            </button>
          </div>

          <div className="templates-container">
            {/* LEFT TEMPLATES SIDEBAR */}
            <aside className={`templates-sidebar ${mobileTemplateView === "picker" ? "mobile-show" : "mobile-hide"}`}>
              <div className="templates-sidebar-header">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <ScrollText size={16} style={{ color: "var(--app-teal)" }} />
                    <strong style={{ fontSize: 13, color: "var(--app-ink)" }}>Formats Library</strong>
                    <span className="status-chip teal" style={{ fontSize: 9 }}>{filteredTemplates.length}</span>
                  </div>
                  <button
                    type="button"
                    className="primary-button small"
                    onClick={() => setShowUploadFormatModal(true)}
                    style={{ fontSize: 11, padding: "4px 8px", display: "inline-flex", alignItems: "center", gap: 4 }}
                    title="Upload chamber standard format (.docx, .pdf, .txt)"
                  >
                    <Plus size={12} /> Upload
                  </button>
                </div>

                <div className="search-field" style={{ width: "100%", height: 32 }}>
                  <Search size={13} style={{ color: "var(--app-muted)" }} />
                  <input
                    placeholder="Search formats, statutes, keywords..."
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    style={{ fontSize: 11 }}
                  />
                  {templateSearch && (
                    <button
                      type="button"
                      onClick={() => setTemplateSearch("")}
                      style={{ background: "none", border: 0, cursor: "pointer", padding: 2, display: "flex" }}
                    >
                      <X size={12} style={{ color: "var(--app-muted)" }} />
                    </button>
                  )}
                </div>

                <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 8 }}>
                  {[
                    "All",
                    "Litigation & Civil",
                    "Criminal & Bail",
                    "Land & Revenue",
                    "Property & Conveyancing",
                    "Notices & Affidavits",
                    "Chamber Uploads"
                  ].map((cat) => (
                    <button
                      key={cat}
                      className={`chat-filter-tab ${templateCategory === cat ? "active" : ""}`}
                      onClick={() => setTemplateCategory(cat)}
                      style={{ fontSize: 9.5, padding: "3px 7px" }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="templates-list">
                {filteredTemplates.length === 0 ? (
                  <div style={{ padding: 24, textAlign: "center", color: "var(--app-muted)", fontSize: 11 }}>
                    <ScrollText size={24} style={{ opacity: 0.3, margin: "0 auto 8px" }} />
                    <div>No formats found matching criteria.</div>
                    <button
                      type="button"
                      className="primary-button small"
                      onClick={() => setShowUploadFormatModal(true)}
                      style={{ marginTop: 10, fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4 }}
                    >
                      <Plus size={12} /> Upload new format
                    </button>
                  </div>
                ) : (
                  filteredTemplates.map((t) => {
                    const isActive = t.id === selectedTemplateId;
                    return (
                      <div
                        key={t.id}
                        className={`template-card ${isActive ? "active" : ""}`}
                        onClick={() => {
                          setSelectedTemplateId(t.id);
                          setMobileTemplateView("preview");
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                          <strong style={{ fontSize: 11.5, color: "var(--app-ink)", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {templateLanguage === "mr" && t.titleMarathi ? t.titleMarathi : t.title}
                          </strong>
                          {t.isCustom && (
                            <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                              <button
                                type="button"
                                className="icon-button"
                                onClick={(e) => handleOpenRename(t, e)}
                                title="Rename format"
                                style={{ padding: 2, height: 20, width: 20, border: 0, background: "none", cursor: "pointer", color: "var(--app-slate)" }}
                              >
                                <Edit2 size={11} />
                              </button>
                              <span className="status-chip indigo" style={{ fontSize: 8.5, padding: "1px 5px", flexShrink: 0 }}>
                                {t.fileName ? t.fileName.split(".").pop()?.toUpperCase() : "Custom"}
                              </span>
                            </div>
                          )}
                        </div>
                        <span style={{ fontSize: 9.5, color: "var(--app-teal)", fontWeight: 600 }}>
                          {t.statute}
                        </span>
                        <small style={{ fontSize: 9.5, color: "var(--app-slate)", lineHeight: 1.35 }}>
                          {templateLanguage === "mr" && t.descriptionMarathi ? t.descriptionMarathi : t.description}
                        </small>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>

            {/* RIGHT PREVIEW & ACTION WINDOW */}
            <main className={`template-preview-window ${mobileTemplateView === "preview" ? "mobile-show" : "mobile-hide"}`}>
              <div className="mobile-template-back-bar">
                <button
                  type="button"
                  className="ghost-button small"
                  onClick={() => setMobileTemplateView("picker")}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 10 }}
                >
                  <ArrowLeft size={13} /> Back to Formats Library
                </button>
              </div>

              {/* PREVIEW TOOLBAR */}
              <div className="template-preview-toolbar">
                <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", flex: 1, minWidth: 0 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong style={{ fontSize: 13.5, color: "var(--app-ink)", display: "inline-block" }}>
                        {templateLanguage === "mr" && activeTemplate.titleMarathi ? activeTemplate.titleMarathi : activeTemplate.title}
                      </strong>
                      <span className="status-chip teal" style={{ fontSize: 10, padding: "2px 7px" }}>
                        {activeTemplate.category}
                      </span>
                      {activeTemplate.isCustom && (
                        <span className="status-chip indigo" style={{ fontSize: 10, padding: "2px 7px" }}>
                          Chamber Upload
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 3, flexWrap: "wrap" }}>
                      <small style={{ fontSize: 11, color: "var(--app-muted)" }}>
                        🏛️ {templateLanguage === "mr" && activeTemplate.forumMarathi ? activeTemplate.forumMarathi : activeTemplate.forum}
                      </small>
                      <span style={{ fontSize: 11, color: "#cbd5e1" }}>·</span>
                      <small style={{ fontSize: 11, color: "var(--app-slate)", fontWeight: 500 }}>
                        ⚖️ {activeTemplate.statute}
                      </small>
                    </div>
                  </div>

                  {/* Language Switcher: English / मराठी */}
                  {!activeTemplate.isCustom && (
                    <div style={{ display: "inline-flex", borderRadius: 6, border: "1px solid #d5dfe6", overflow: "hidden", background: "#f8fbfb", marginLeft: "auto" }}>
                      <button
                        type="button"
                        onClick={() => setTemplateLanguage("en")}
                        style={{
                          padding: "4px 10px",
                          fontSize: 11,
                          fontWeight: templateLanguage === "en" ? 700 : 500,
                          background: templateLanguage === "en" ? "var(--app-teal)" : "transparent",
                          color: templateLanguage === "en" ? "white" : "var(--app-slate)",
                          border: 0,
                          cursor: "pointer",
                          transition: "all 0.15s ease"
                        }}
                        title="Switch to English court format"
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setTemplateLanguage("mr")}
                        style={{
                          padding: "4px 10px",
                          fontSize: 11,
                          fontWeight: templateLanguage === "mr" ? 700 : 500,
                          background: templateLanguage === "mr" ? "var(--app-teal)" : "transparent",
                          color: templateLanguage === "mr" ? "white" : "var(--app-slate)",
                          border: 0,
                          cursor: "pointer",
                          transition: "all 0.15s ease"
                        }}
                        title="Switch to Marathi court format (मराठी न्यायालयीन मसुदा)"
                      >
                        मराठी
                      </button>
                    </div>
                  )}
                </div>

                {/* Action buttons: Download As Is, Download Word, Plain Text, Rename, Copy, Print, Delete */}
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  {activeTemplate.isCustom && activeTemplate.fileData ? (
                    <button
                      type="button"
                      className="primary-button small"
                      onClick={() => handleDownloadFormat("as-is")}
                      title={`Download exact file as-is (${activeTemplate.fileName || "file"})`}
                      style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                    >
                      <Download size={13} />
                      <span>Download as is ({activeTemplate.fileName?.split(".").pop()?.toUpperCase() || "FILE"})</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="primary-button small"
                        onClick={() => handleDownloadFormat("docx")}
                        title="Download standard format for Microsoft Word (.docx)"
                        style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                      >
                        <Download size={13} />
                        <span>Download Word (.docx)</span>
                      </button>
                      <button
                        type="button"
                        className="secondary-button small"
                        onClick={() => handleDownloadFormat("txt")}
                        title="Download plain text format (.txt)"
                        style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                      >
                        <Download size={13} />
                        <span>Plain Text (.txt)</span>
                      </button>
                    </>
                  )}
                  {activeTemplate.isCustom && (
                    <button
                      type="button"
                      className="secondary-button small"
                      onClick={() => handleOpenRename(activeTemplate)}
                      title="Rename this format"
                      style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                    >
                      <Edit2 size={13} />
                      <span>Rename</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="secondary-button small"
                    onClick={handleCopyToClipboard}
                    title="Copy complete format text to clipboard"
                    style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                  >
                    {copiedFormat ? <Check size={13} style={{ color: "#16a34a" }} /> : <Copy size={13} />}
                    <span>{copiedFormat ? "Copied!" : "Copy Text"}</span>
                  </button>
                  <button
                    type="button"
                    className="secondary-button small"
                    onClick={handlePrintFormat}
                    title="Print standard format or export as PDF"
                    style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
                  >
                    <Printer size={13} />
                    <span>Print / PDF</span>
                  </button>
                  {activeTemplate.isCustom && (
                    <button
                      type="button"
                      className="ghost-button small danger"
                      onClick={() => handleDeleteCustomFormat(activeTemplate.id)}
                      title="Delete this custom format from chamber library"
                      style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "#dc2626" }}
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>

              {/* PDF LIVE EMBED PREVIEW OR CLEAN A4 LEGAL PAPER SCROLL VIEW */}
              {activeTemplate.fileData && (activeTemplate.mimeType === "application/pdf" || activeTemplate.fileName?.toLowerCase().endsWith(".pdf")) ? (
                <div style={{ padding: 16, width: "100%", height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "var(--app-ink)" }}>
                      <FileText size={15} style={{ color: "#dc2626" }} />
                      <span>{activeTemplate.fileName || activeTemplate.title}</span>
                      <small style={{ color: "var(--app-muted)", fontWeight: 500 }}>
                        {activeTemplate.fileSize ? `(${(activeTemplate.fileSize / 1024).toFixed(1)} KB)` : ""} · Live PDF Preview
                      </small>
                    </div>
                    <button
                      type="button"
                      className="primary-button small"
                      onClick={() => handleDownloadFormat("as-is")}
                      style={{ fontSize: 11, padding: "4px 10px", display: "inline-flex", alignItems: "center", gap: 4 }}
                    >
                      <Download size={12} /> Download PDF as is
                    </button>
                  </div>
                  <PdfViewer
                    url={activeTemplate.fileData}
                    fileName={activeTemplate.fileName || activeTemplate.title}
                    height="calc(100vh - 300px)"
                    onDownload={() => handleDownloadFormat("as-is")}
                  />
                </div>
              ) : activeTemplate.isCustom && activeTemplate.fileName?.toLowerCase().endsWith(".docx") ? (
                <div className="template-paper-scroll" ref={paperScrollRef}>
                  <div className="template-legal-paper">
                    {/* WORD DOCUMENT PREVIEW BANNER */}
                    <div style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: 8, padding: "16px 20px", marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 44, height: 44, borderRadius: 8, background: "#0284c7", color: "white", display: "grid", placeItems: "center" }}>
                          <FileText size={24} />
                        </div>
                        <div>
                          <strong style={{ fontSize: 14, color: "#0369a1", display: "block" }}>
                            {activeTemplate.fileName || activeTemplate.title}
                          </strong>
                          <small style={{ fontSize: 11, color: "#0284c7" }}>
                            Microsoft Word (.docx) Format · {activeTemplate.fileSize ? `${(activeTemplate.fileSize / 1024).toFixed(1)} KB` : "Document"}
                          </small>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          className="primary-button small"
                          onClick={() => handleDownloadFormat("as-is")}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                        >
                          <Download size={12} /> Download original (.docx) as is
                        </button>
                        <button
                          type="button"
                          className="secondary-button small"
                          onClick={() => handleOpenRename(activeTemplate)}
                          style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                        >
                          <Edit2 size={12} /> Rename
                        </button>
                      </div>
                    </div>

                    {/* DRAFT CONTENT */}
                    <div style={{ fontSize: 14.5, lineHeight: 1.85, color: "#0f172a", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                      {templateContent}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="template-paper-scroll" ref={paperScrollRef}>
                  <div className="template-legal-paper">
                    {/* COURT HEADER & EMBLAZONED PRACTICE SEAL */}
                    <div style={{ textAlign: "center", borderBottom: "2px solid #0f172a", paddingBottom: 16, marginBottom: 28 }}>
                      <div style={{ fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
                        {activeTemplate.statute} · Standard Court Practice Format
                      </div>
                      <div style={{ fontSize: 18, fontWeight: 700, color: "#0f172a", marginTop: 8, fontFamily: '"Times New Roman", Times, serif' }}>
                        {templateLanguage === "mr" && activeTemplate.forumMarathi ? activeTemplate.forumMarathi : activeTemplate.forum}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: "var(--app-teal)", marginTop: 4 }}>
                        {templateLanguage === "mr" && activeTemplate.titleMarathi ? activeTemplate.titleMarathi : activeTemplate.title}
                      </div>
                    </div>

                    {/* DRAFT CONTENT */}
                    <div style={{ fontSize: 14.5, lineHeight: 1.85, color: "#0f172a", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                      {templateContent}
                    </div>
                  </div>
                </div>
              )}
            </main>
          </div>
        </div>
      )}

      {/* RENAME STANDARD FORMAT MODAL */}
      {renamingFormat && (
        <div className="modal-layer">
          <div className="drawer-scrim" onClick={() => setRenamingFormat(null)} />
          <div
            className="task-modal"
            style={{
              background: "white",
              borderRadius: 14,
              width: "min(460px, 92%)",
              zIndex: 100,
              position: "relative",
              padding: "20px 22px",
              boxShadow: "0 20px 40px rgba(15, 23, 42, 0.22)"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--app-ink)", display: "flex", alignItems: "center", gap: 8 }}>
                <Edit2 size={16} style={{ color: "var(--app-teal)" }} /> Rename Standard Format
              </h3>
              <button className="icon-button" onClick={() => setRenamingFormat(null)}><X size={15} /></button>
            </div>
            <form onSubmit={handleSaveRename}>
              <label style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "var(--app-ink)", marginBottom: 6 }}>
                Format Name / Title
              </label>
              <input
                type="text"
                className="input-field"
                value={newFormatTitle}
                onChange={(e) => setNewFormatTitle(e.target.value)}
                autoFocus
                style={{ width: "100%", fontSize: 13, padding: "8px 12px", borderRadius: 8, marginBottom: 16 }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="secondary-button" onClick={() => setRenamingFormat(null)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={!newFormatTitle.trim()}>
                  Save changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UPLOAD STANDARD FORMAT MODAL */}
      {showUploadFormatModal && (
        <UploadFormatModal
          onClose={() => setShowUploadFormatModal(false)}
          onSave={handleSaveCustomFormat}
        />
      )}
    </>
  );
}
