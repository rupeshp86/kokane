import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, AlertTriangle, ArrowLeft, ArrowRight, ArrowUpRight, BriefcaseBusiness, Building2, CalendarDays, Check, CheckCircle2, CheckSquare, ChevronLeft, ChevronRight, Circle, Clock3, Download, Edit2, Edit3, Eye, FileSpreadsheet, FileText, Filter, Gavel, Info, Landmark, ListChecks, Mail, MapPin, MessageCircle, Pencil, Phone, Plus, Scale, ScrollText, Search, ShieldCheck, SlidersHorizontal, Sparkles, UploadCloud, X } from "lucide-react";
import { createPracticeApi, type ApiClient, type ApiDocument, type ApiLandRecord, type ApiLandRecordCreate, type ApiMatter, type ApiProceeding, type ApiUser } from "../../lib/api";
import type { NavKey, PracticeAreaKey, Task } from "../../types";
import { PRACTICE_AREA_CONFIG, MATTER_STATUS_OPTIONS, getMatterStatusMeta } from "../../constants/practiceAreas";
import { getStageDetails } from "../../constants/stageRequirements";
import { PaginationBar, SearchableSelect, SectionTitle, type SearchableOption } from "../common";
import { PropertyParcelModal, TitleChainModal } from "../modals";
import { getTaskOverdueInfo } from "./TasksView";

const defaultProperties = [
  { id: "prop-1", matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", matter_name: "State v. Rohan Deshmukh", title: "Wakad residential parcel", ref: "Survey 48/2 · CTS 109", loc: "Wakad, Pune", status: "Title review", docs: ["7/12 Extract", "CTS Card", "Search Report"] },
  { id: "prop-1", matter_id: "f65c92c8-ef54-47ef-a035-715bc9a25bda", matter_name: "Shinde property due diligence", title: "Wakad residential parcel", ref: "Survey 48/2 · CTS 109", loc: "Wakad, Pune", status: "Title review", docs: ["7/12 Extract", "CTS Card", "Search Report"] },
  { id: "prop-2", matter_id: "3650d52e-d62d-49f5-a67d-71169149c14d", matter_name: "Deshpande family mutation", title: "Deshpande family land", ref: "Gat 214 · Hissa 3", loc: "Haveli, Pune", status: "Mutation linked", docs: ["Ferfar Entry 24/2026", "7/12 Extract"] },
  { id: "prop-3", matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", matter_name: "Kulkarni v. Patil", title: "Kulkarni ancestral home", ref: "CTS 782 · Property card", loc: "Shivajinagar, Pune", status: "Evidence collected", docs: ["CTS Card", "Old Mutation Entry"] }
];

export function MattersView({
  matters,
  clients,
  proceedings,
  tasks,
  documents,
  user,
  focusMatter,
  onOpenMatterDetail,
  onBack,
  previousLabel,
  initialTab = "register",
  onAddMatter,
  onEditMatter,
  onSaveMatter,
  onUpdateCaseDetails,
  onUpdateStage,
  onAddTask,
  onAddProceeding,
  onUploadDoc,
  onRecordHearing,
  onNavigateToClient,
  onPreviewDoc,
  onDownloadDoc,
  onOpenTask,
  onUpdateDocState,
  onApproveDoc,
  landRecords,
  onAddParcel,
  onEditParcel,
  onViewTitleChain,
  onSaveParcel,
  onDeleteParcel,
  onNavigate,
  onNotify
}: {
  matters: ApiMatter[];
  clients: ApiClient[];
  proceedings: ApiProceeding[];
  tasks: Task[];
  documents: ApiDocument[];
  user?: ApiUser | null;
  focusMatter?: string;
  onOpenMatterDetail?: (id: string, title: string) => void;
  onBack?: () => void;
  previousLabel?: string;
  initialTab?: "register" | "proceedings" | "properties";
  onAddMatter: () => void;
  onEditMatter: (m: ApiMatter) => void;
  onSaveMatter?: (initial: ApiMatter, draft: Partial<ApiMatter>) => Promise<void> | void;
  onUpdateCaseDetails?: (matterId: string, caseDetails: Record<string, any>) => Promise<void> | void;
  onUpdateStage?: (matter: ApiMatter, newStage: string) => void;
  onAddTask?: (matterId?: string) => void;
  onAddProceeding?: (matterId?: string) => void;
  onUploadDoc?: (matterId?: string, prefillTitle?: string) => void;
  onRecordHearing?: (matterId?: string, proceedingId?: string) => void;
  onNavigateToClient?: (cid: string) => void;
  onPreviewDoc?: (doc: ApiDocument) => void;
  onDownloadDoc?: (doc: ApiDocument) => void;
  onOpenTask?: (taskId: string) => void;
  onUpdateDocState?: (docId: string, newState: string) => Promise<void> | void;
  onApproveDoc?: (docId: string) => Promise<void> | void;
  landRecords?: ApiLandRecord[];
  onAddParcel?: (matterId?: string) => void;
  onEditParcel?: (parcel: any) => void;
  onViewTitleChain?: (parcel: any) => void;
  onSaveParcel?: (parcel: ApiLandRecordCreate, id?: string) => Promise<any> | void;
  onDeleteParcel?: (id: string) => Promise<any> | void;
  onNavigate: (key: NavKey) => void;
  onNotify: (msg: string) => void;
}) {
  const [matterTab, setMatterTab] = useState<"register" | "proceedings" | "properties">(initialTab);
  const [viewMode, setViewMode] = useState<"cards" | "detail">(focusMatter ? "detail" : "cards");
  const [isEditing360, setIsEditing360] = useState(false);
  const [editDraft, setEditDraft] = useState<Partial<ApiMatter>>({});
  const [editCaseDetails, setEditCaseDetails] = useState<Record<string, any>>({});
  const [editDraftErrors, setEditDraftErrors] = useState<{ title?: string }>({});
  const [isSaving360, setIsSaving360] = useState(false);
  const [search, setSearch] = useState("");
  const [practiceFilter, setPracticeFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [forumFilter, setForumFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"nextDate" | "recent" | "priority" | "title">("nextDate");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  // Live Property & Land Registry State & Modals
  const [localLandRecords, setLocalLandRecords] = useState<ApiLandRecord[]>([]);
  const [isParcelModalOpen, setIsParcelModalOpen] = useState(false);
  const [editingParcel, setEditingParcel] = useState<any | null>(null);
  const [parcelDefaultMatterId, setParcelDefaultMatterId] = useState<string | undefined>(undefined);
  const [titleChainModalOpen, setTitleChainModalOpen] = useState(false);
  const [selectedParcelForChain, setSelectedParcelForChain] = useState<any | null>(null);

  useEffect(() => {
    if (landRecords) {
      setLocalLandRecords(landRecords);
    } else {
      const api = createPracticeApi();
      api.listLandRecords().then(setLocalLandRecords).catch(() => {});
    }
  }, [landRecords]);

  useEffect(() => {
    setIsEditing360(false);
    setEditDraft({});
    setEditCaseDetails({});
    setEditDraftErrors({});
    if (focusMatter) {
      const match = matters.find((m) => m.title === focusMatter || m.id === focusMatter);
      if (match) {
        setSelectedId(match.id);
        setViewMode("detail");
      }
    } else {
      setViewMode("cards");
    }
  }, [focusMatter, matters]);

  const initial = focusMatter ? matters.find((m) => m.title === focusMatter || m.id === focusMatter) || matters[0] : matters[0];
  const [selectedId, setSelectedId] = useState(initial?.id || "");

  const clientMap = useMemo(() => {
    const map = new Map<string, ApiClient>();
    clients.forEach((c) => map.set(c.id, c));
    return map;
  }, [clients]);

  const clientOptions = useMemo<SearchableOption[]>(
    () =>
      clients.map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: c.phone || c.email || undefined,
        badge: c.client_type || undefined,
        badgeTone: "slate" as const
      })),
    [clients]
  );

  const activeCount = useMemo(
    () =>
      matters.filter((m) => {
        const s = m.status?.toLowerCase().replace(/[\s\-_]+/g, "");
        return !s || s === "active";
      }).length,
    [matters]
  );

  useEffect(() => {
    setPage(1);
  }, [search, practiceFilter, priorityFilter, statusFilter, forumFilter, sortBy]);

  const filteredAndSorted = useMemo(() => {
    const q = search.toLowerCase().trim();
    const qDigits = q.replace(/\D/g, "");

    const matched = matters.filter((m) => {
      const client = clientMap.get(m.client_id);
      if (q) {
        const titleMatch = m.title.toLowerCase().includes(q);
        const caseNoMatch = m.case_number ? m.case_number.toLowerCase().includes(q) : false;
        const courtMatch = m.court_forum ? m.court_forum.toLowerCase().includes(q) : false;
        const practiceMatch = m.practice_area.toLowerCase().includes(q);
        const typeMatch = m.case_type ? m.case_type.toLowerCase().includes(q) : false;
        const stageMatch = m.current_stage ? m.current_stage.toLowerCase().includes(q) : false;
        const opponentMatch = m.opponent_name ? m.opponent_name.toLowerCase().includes(q) : false;
        const nextActionMatch = m.next_action ? m.next_action.toLowerCase().includes(q) : false;
        const matterIdMatch = m.id.toLowerCase().includes(q);
        const caseDetailsMatch = m.case_details ? m.case_details.toLowerCase().includes(q) : false;

        const clientNameMatch = client ? client.name.toLowerCase().includes(q) : false;
        const clientIdMatch = client ? client.id.toLowerCase().includes(q) : false;
        const clientPhoneMatch = client?.phone
          ? client.phone.toLowerCase().includes(q) || (qDigits.length >= 3 && client.phone.replace(/\D/g, "").includes(qDigits))
          : false;
        const clientCityMatch = client?.city ? client.city.toLowerCase().includes(q) : false;

        if (
          !titleMatch &&
          !caseNoMatch &&
          !courtMatch &&
          !practiceMatch &&
          !typeMatch &&
          !stageMatch &&
          !opponentMatch &&
          !nextActionMatch &&
          !matterIdMatch &&
          !caseDetailsMatch &&
          !clientNameMatch &&
          !clientIdMatch &&
          !clientPhoneMatch &&
          !clientCityMatch
        ) {
          return false;
        }
      }

      if (practiceFilter !== "all" && m.practice_area !== practiceFilter) {
        return false;
      }
      if (priorityFilter !== "all" && m.priority?.toLowerCase() !== priorityFilter.toLowerCase()) {
        return false;
      }
      if (statusFilter !== "all") {
        const mMeta = getMatterStatusMeta(m.status);
        const fClean = statusFilter.toLowerCase().replace(/[\s\-_]+/g, "");
        const mClean = mMeta.key.replace(/[\s\-_]+/g, "");
        if (fClean !== mClean) {
          if (fClean === "deprioritised" && (mClean === "onhold" || mClean === "picklater")) {
            // match
          } else if (fClean === "completed" && mClean === "closed") {
            // match
          } else {
            return false;
          }
        }
      }
      if (forumFilter !== "all" && (!m.court_forum || !m.court_forum.toLowerCase().includes(forumFilter.toLowerCase()))) {
        return false;
      }

      return true;
    });

    return matched.sort((a, b) => {
      if (sortBy === "nextDate") {
        if (!a.next_date && !b.next_date) return 0;
        if (!a.next_date) return 1;
        if (!b.next_date) return -1;
        return new Date(a.next_date).getTime() - new Date(b.next_date).getTime();
      }
      if (sortBy === "recent") {
        const timeA = new Date(a.updated_at || a.created_at || 0).getTime();
        const timeB = new Date(b.updated_at || b.created_at || 0).getTime();
        return timeB - timeA;
      }
      if (sortBy === "priority") {
        const prioOrder: Record<string, number> = { critical: 0, high: 1, normal: 2, low: 3 };
        const pA = prioOrder[a.priority?.toLowerCase()] ?? 2;
        const pB = prioOrder[b.priority?.toLowerCase()] ?? 2;
        return pA - pB;
      }
      if (sortBy === "title") {
        return a.title.localeCompare(b.title);
      }
      return 0;
    });
  }, [matters, clientMap, search, practiceFilter, priorityFilter, statusFilter, forumFilter, sortBy]);

  const allProperties = useMemo(() => {
    const fromApi = localLandRecords.map((l) => ({
      id: l.id,
      matter_id: l.matter_id,
      matter_name: matters.find((m) => m.id === l.matter_id)?.title || "Chamber Matter",
      title: l.title,
      ref: l.reference,
      reference: l.reference,
      loc: [l.village, l.taluka, l.district].filter(Boolean).join(", "),
      village: l.village,
      taluka: l.taluka,
      district: l.district,
      status: l.status,
      record_type: l.record_type,
      source: l.source,
      notes: l.notes,
      docs: (l as any).docs || (l.record_type ? [l.record_type] : ["7/12 Extract", "CTS Card", "Search Report"])
    }));

    const defaults = defaultProperties.filter(
      (dp) => !fromApi.some((fa) => fa.ref === dp.ref && (fa.matter_id === dp.matter_id || fa.title === dp.title))
    );

    return [...fromApi, ...defaults];
  }, [localLandRecords, matters]);

  const handleOpenAddParcel = (matterId?: string) => {
    if (onAddParcel) {
      onAddParcel(matterId);
    } else {
      setEditingParcel(null);
      setParcelDefaultMatterId(matterId);
      setIsParcelModalOpen(true);
    }
  };

  const handleOpenEditParcel = (parcel: any) => {
    if (onEditParcel) {
      onEditParcel(parcel);
    } else {
      setEditingParcel(parcel);
      setParcelDefaultMatterId(parcel.matter_id);
      setIsParcelModalOpen(true);
    }
  };

  const handleOpenTitleChain = (parcel: any) => {
    if (onViewTitleChain) {
      onViewTitleChain(parcel);
    } else {
      setSelectedParcelForChain(parcel);
      setTitleChainModalOpen(true);
    }
  };

  const handleSaveParcelRecord = async (draft: ApiLandRecordCreate & { docs?: string[] }, id?: string) => {
    try {
      if (onSaveParcel) {
        await onSaveParcel(draft, id);
      } else {
        const api = createPracticeApi();
        if (id && !id.startsWith("prop-")) {
          const updated = await api.updateLandRecord(id, draft);
          setLocalLandRecords((prev) => prev.map((l) => (l.id === id ? updated : l)));
          onNotify(`Property parcel "${updated.title}" updated`);
        } else {
          const created = await api.createLandRecord(draft);
          setLocalLandRecords((prev) => [created, ...prev]);
          onNotify(`Property parcel "${created.title}" registered`);
        }
      }
      setIsParcelModalOpen(false);
      setEditingParcel(null);
    } catch (err: any) {
      onNotify(`Error saving parcel: ${err.message || "Failed"}`);
    }
  };

  const handleDeleteParcelRecord = async (id: string) => {
    try {
      if (onDeleteParcel) {
        await onDeleteParcel(id);
      } else {
        if (!id.startsWith("prop-")) {
          const api = createPracticeApi();
          await api.deleteLandRecord(id);
        }
        setLocalLandRecords((prev) => prev.filter((l) => l.id !== id));
        onNotify("Property parcel removed");
      }
      setIsParcelModalOpen(false);
      setEditingParcel(null);
      setTitleChainModalOpen(false);
      setSelectedParcelForChain(null);
    } catch (err: any) {
      onNotify(`Error deleting parcel: ${err.message || "Failed"}`);
    }
  };

  const totalItems = filteredAndSorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const pagedMatters = filteredAndSorted.slice(startIndex, endIndex);

  const selectedMatter = matters.find((m) => m.id === selectedId) || filteredAndSorted[0] || matters[0];
  const linkedClient = selectedMatter ? clients.find((c) => c.id === selectedMatter.client_id) : undefined;
  const clientName = linkedClient?.name || "Client";
  const linkedProceedings = selectedMatter ? proceedings.filter((p) => p.matter_id === selectedMatter.id) : [];
  const linkedTasks = selectedMatter ? tasks.filter((t) => t.matterId === selectedMatter.id) : [];
  const linkedDocs = selectedMatter ? documents.filter((d) => d.matter_id === selectedMatter.id) : [];
  const linkedProperties = selectedMatter ? allProperties.filter((p) => p.matter_id === selectedMatter.id || p.matter_name === selectedMatter.title) : [];

  const currentAreaConfig = selectedMatter ? (PRACTICE_AREA_CONFIG[selectedMatter.practice_area as PracticeAreaKey] || PRACTICE_AREA_CONFIG["Civil litigation"]) : PRACTICE_AREA_CONFIG["Civil litigation"];
  const stages = currentAreaConfig.stages;
  const currentStageIdx = selectedMatter ? Math.max(0, stages.indexOf(selectedMatter.current_stage || stages[0])) : 0;

  const caseDetails = useMemo(() => {
    if (!selectedMatter || !selectedMatter.case_details) return {};
    try {
      return JSON.parse(selectedMatter.case_details);
    } catch {
      return {};
    }
  }, [selectedMatter?.case_details]);

  const currentMatterIndex = useMemo(() => {
    return filteredAndSorted.findIndex((m) => m.id === selectedId);
  }, [filteredAndSorted, selectedId]);

  const startEditing360 = () => {
    if (!selectedMatter) return;
    setEditDraft({
      title: selectedMatter.title,
      client_id: selectedMatter.client_id,
      practice_area: selectedMatter.practice_area,
      case_type: selectedMatter.case_type || "",
      court_forum: selectedMatter.court_forum || "",
      case_number: selectedMatter.case_number || "",
      opponent_name: selectedMatter.opponent_name || "",
      status: selectedMatter.status || "active",
      priority: selectedMatter.priority || "normal",
      next_date: selectedMatter.next_date || "",
      next_action: selectedMatter.next_action || ""
    });
    setEditCaseDetails({
      ...caseDetails,
      case_theory: caseDetails.case_theory || caseDetails.notes || ""
    });
    setEditDraftErrors({});
    setIsEditing360(true);
  };

  const cancelEditing360 = () => {
    setIsEditing360(false);
    setEditDraft({});
    setEditCaseDetails({});
    setEditDraftErrors({});
  };

  const updateDraftField = (field: keyof ApiMatter, val: any) => {
    setEditDraft((prev) => ({ ...prev, [field]: val }));
    if (field === "title" && val?.trim()) {
      setEditDraftErrors((prev) => ({ ...prev, title: undefined }));
    }
  };

  const updateCaseDetailField = (key: string, val: any) => {
    setEditCaseDetails((prev) => ({ ...prev, [key]: val }));
  };

  const saveEditing360 = async () => {
    if (!selectedMatter) return;
    const trimmedTitle = editDraft.title?.trim();
    if (!trimmedTitle) {
      setEditDraftErrors({ title: "Matter title is required" });
      onNotify("Matter title is required");
      return;
    }
    setIsSaving360(true);
    try {
      const payload: Partial<ApiMatter> = {
        title: trimmedTitle,
        client_id: editDraft.client_id || selectedMatter.client_id,
        practice_area: editDraft.practice_area || selectedMatter.practice_area,
        case_type: editDraft.case_type?.trim() || null,
        court_forum: editDraft.court_forum?.trim() || null,
        case_number: editDraft.case_number?.trim() || null,
        opponent_name: editDraft.opponent_name?.trim() || null,
        status: editDraft.status || "active",
        priority: editDraft.priority || "normal",
        next_date: editDraft.next_date || null,
        next_action: editDraft.next_action?.trim() || null,
        case_details: JSON.stringify(editCaseDetails)
      };

      if (onSaveMatter) {
        await onSaveMatter(selectedMatter, payload);
      } else {
        onEditMatter({ ...selectedMatter, ...payload });
      }
      setIsEditing360(false);
      onNotify(`Saved updates for matter "${trimmedTitle}"`);
    } catch (err: any) {
      onNotify(`Save error: ${err.message || "Failed to update matter"}`);
    } finally {
      setIsSaving360(false);
    }
  };


  if (matterTab === "register" && viewMode === "detail" && selectedMatter) {
    return (
      <div style={{ display: "grid", gap: 16 }}>
        {/* Top Dedicated Navigation Header for Full-Page View */}
        <div className="detail-top-nav-bar" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: "12px 18px", boxShadow: "0 1px 3px rgba(0,0,0,0.03)", flexWrap: "wrap", gap: 12 }}>
          <div className="detail-nav-left" style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <button
              type="button"
              className="secondary-button detail-back-btn"
              onClick={() => (onBack ? onBack() : setViewMode("cards"))}
              style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 600, color: "var(--app-ink)", height: 36, padding: "0 16px", borderRadius: 8, background: "white", border: "1px solid var(--app-border)" }}
            >
              <ArrowLeft size={16} style={{ color: "var(--app-teal)" }} /> <span>{previousLabel ? `Back to ${previousLabel}` : "Back to Matters"}</span>
            </button>
            <div className="detail-nav-divider" style={{ height: 20, width: 1, background: "var(--app-border)" }} />
            <div className="detail-nav-title" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
              <span style={{ color: "var(--app-muted)", cursor: "pointer" }} onClick={() => (onBack ? onBack() : setViewMode("cards"))}>Matters</span>
              <span style={{ color: "var(--app-muted)" }}>/</span>
              <strong style={{ color: "var(--app-ink)", fontWeight: 700 }}>{selectedMatter.title}</strong>
              {selectedMatter.case_number && (
                <span style={{ fontSize: 11, fontFamily: "monospace", color: "var(--app-muted)", background: "var(--app-canvas)", padding: "2px 6px", borderRadius: 4 }}>
                  {selectedMatter.case_number}
                </span>
              )}
              {(() => {
                const sMeta = getMatterStatusMeta(selectedMatter.status);
                return (
                  <span className={`status-chip ${sMeta.tone}`} style={{ fontSize: 10, display: "inline-flex", alignItems: "center", gap: 3 }}>
                    <span>{sMeta.icon}</span> {sMeta.label}
                  </span>
                );
              })()}
            </div>
          </div>

          <div className="detail-nav-actions" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {onAddProceeding && (
              <button
                type="button"
                className="secondary-button small"
                onClick={() => onAddProceeding(selectedMatter.id)}
                style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 32, fontSize: 12 }}
              >
                <Gavel size={13} /> Proceeding
              </button>
            )}
            {onAddTask && (
              <button
                type="button"
                className="secondary-button small"
                onClick={() => onAddTask(selectedMatter.id)}
                style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 32, fontSize: 12 }}
              >
                <Plus size={13} /> Task
              </button>
            )}
            {onUploadDoc && (
              <button
                type="button"
                className="secondary-button small"
                onClick={() => onUploadDoc(selectedMatter.id)}
                style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 32, fontSize: 12 }}
              >
                <UploadCloud size={13} /> Document
              </button>
            )}
          </div>
        </div>

        {/* Dedicated Full-Width Matter 360 Workspace (No left roster) */}
        <section className="panel detail-panel" style={{ width: "100%", maxWidth: "100%", margin: 0 }}>
          <div className="matter-detail-hero">
            <div className="client-avatar teal" style={{ width: 44, height: 44, fontSize: 13, flexShrink: 0, display: "grid", placeItems: "center" }}>
              <Gavel size={20} />
            </div>
            <div className="detail-hero-copy">
              <div className="event-topline">
                {isEditing360 ? (
                  <>
                    <select
                      value={editDraft.status || selectedMatter.status || "active"}
                      onChange={(e) => updateDraftField("status", e.target.value)}
                      style={{ height: 26, fontSize: 11, borderRadius: 4, padding: "0 6px", border: "1px solid var(--app-border)", background: "white" }}
                    >
                      {MATTER_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={editDraft.priority || "normal"}
                      onChange={(e) => updateDraftField("priority", e.target.value)}
                      style={{ height: 26, fontSize: 11, borderRadius: 4, padding: "0 6px", border: "1px solid var(--app-border)", background: "white" }}
                    >
                      <option value="normal">Normal Priority</option>
                      <option value="high">High Priority</option>
                      <option value="critical">Critical Priority</option>
                      <option value="low">Low Priority</option>
                    </select>
                    <select
                      value={editDraft.practice_area || selectedMatter.practice_area}
                      onChange={(e) => updateDraftField("practice_area", e.target.value)}
                      style={{ height: 26, fontSize: 11, borderRadius: 4, padding: "0 6px", border: "1px solid var(--app-border)", background: "white" }}
                    >
                      <option value="Civil litigation">Civil litigation</option>
                      <option value="Criminal / Bail">Criminal / Bail</option>
                      <option value="Family / Succession">Family / Succession</option>
                      <option value="Revenue / Land">Revenue / Land</option>
                      <option value="Property documentation">Property documentation</option>
                      <option value="Commercial / Arbitration">Commercial / Arbitration</option>
                    </select>
                    <span>ID: {selectedMatter.id.slice(0, 8)}</span>
                  </>
                ) : (
                  <>
                    {(() => {
                      const sMeta = getMatterStatusMeta(selectedMatter.status);
                      return (
                        <span className={`status-chip ${sMeta.tone}`} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                          <span>{sMeta.icon}</span> {sMeta.label}
                        </span>
                      );
                    })()}
                    <span className="status-chip" style={{ background: "var(--app-canvas)", color: "var(--app-ink)", fontWeight: 600 }}>
                      {selectedMatter.case_type || selectedMatter.practice_area}
                    </span>
                    {selectedMatter.court_forum && (
                      <span className="status-chip" style={{ background: "var(--app-teal-soft)", color: "var(--app-teal)" }}>
                        {selectedMatter.court_forum}
                      </span>
                    )}
                    <span className={`status-chip ${selectedMatter.priority?.toLowerCase() === "critical" ? "coral" : selectedMatter.priority?.toLowerCase() === "high" ? "gold" : "slate"}`} style={{ textTransform: "capitalize" }}>
                      {selectedMatter.priority} priority
                    </span>
                    <span>ID: {selectedMatter.id.slice(0, 8)}</span>
                  </>
                )}
              </div>
              {isEditing360 ? (
                <div style={{ marginTop: 4, marginBottom: 4 }}>
                  <input
                    value={editDraft.title || ""}
                    onChange={(e) => updateDraftField("title", e.target.value)}
                    placeholder="Matter / Suit Title *"
                    style={{
                      fontSize: 20,
                      fontWeight: 700,
                      color: "var(--app-ink)",
                      padding: "4px 10px",
                      borderRadius: 6,
                      border: editDraftErrors.title ? "1.5px solid #ef4444" : "1.5px solid var(--app-teal)",
                      background: editDraftErrors.title ? "#fff5f5" : "white",
                      width: "min(480px, 100%)"
                    }}
                  />
                  {editDraftErrors.title && (
                    <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                      <AlertCircle size={12} style={{ flexShrink: 0 }} /> {editDraftErrors.title}
                    </span>
                  )}
                </div>
              ) : (
                <h2>{selectedMatter.title}</h2>
              )}

              {isEditing360 ? (
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 4, fontSize: 12 }}>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 5, minWidth: 160, maxWidth: 220 }}>
                    <span style={{ color: "var(--app-muted)", flexShrink: 0 }}>Client:</span>
                    <SearchableSelect
                      options={clientOptions}
                      value={editDraft.client_id || selectedMatter.client_id}
                      onChange={(newCid) => updateDraftField("client_id", newCid)}
                      placeholder="Select client..."
                      searchPlaceholder="Search 1,000s of clients..."
                      itemName="clients"
                      triggerStyle={{
                        minHeight: 26,
                        height: 26,
                        padding: "0 6px",
                        fontSize: 11.5,
                        borderRadius: 4
                      }}
                      popoverWidth={280}
                    />
                  </div>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <span style={{ color: "var(--app-muted)" }}>Case No:</span>
                    <input
                      value={editDraft.case_number || ""}
                      onChange={(e) => updateDraftField("case_number", e.target.value)}
                      placeholder="e.g. Spl Civil Suit 118/2026"
                      style={{ height: 26, fontSize: 11.5, borderRadius: 4, border: "1px solid var(--app-border)", padding: "0 6px", width: 155, fontFamily: "monospace" }}
                    />
                  </label>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <span style={{ color: "var(--app-muted)" }}>Opponent:</span>
                    <input
                      value={editDraft.opponent_name || ""}
                      onChange={(e) => updateDraftField("opponent_name", e.target.value)}
                      placeholder="Opponent Name"
                      style={{ height: 26, fontSize: 11.5, borderRadius: 4, border: "1px solid var(--app-border)", padding: "0 6px", width: 140 }}
                    />
                  </label>
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 4, fontSize: 13, color: "var(--app-slate)" }}>
                  <span>
                    Client:{" "}
                    {onNavigateToClient && linkedClient ? (
                      <button
                        type="button"
                        onClick={() => onNavigateToClient(linkedClient.id)}
                        style={{ background: "none", border: 0, padding: 0, color: "var(--app-teal)", fontWeight: 700, cursor: "pointer", textDecoration: "underline", fontSize: 13 }}
                        title="Open client 360 profile"
                      >
                        {clientName}
                      </button>
                    ) : (
                      <strong>{clientName}</strong>
                    )}
                  </span>
                  {linkedClient?.phone && (
                    <a
                      href={`https://wa.me/${linkedClient.phone.replace(/\D/g, "").length === 10 ? `91${linkedClient.phone.replace(/\D/g, "")}` : linkedClient.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Case Update: ${selectedMatter.title} (${selectedMatter.case_number || "Court Case"}) - Kokane Associates`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: "#16a34a", display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11, background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "1px 6px", borderRadius: 4, textDecoration: "none", fontWeight: 600 }}
                      title={`Chat with ${clientName} on WhatsApp`}
                    >
                      <MessageCircle size={11} /> WhatsApp
                    </a>
                  )}
                  {linkedClient?.email && (
                    <a
                      href={`mailto:${linkedClient.email}?subject=${encodeURIComponent(`Case Update: ${selectedMatter.title} - Kokane Associates`)}`}
                      style={{ color: "var(--app-indigo)", display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11, background: "var(--app-canvas)", border: "1px solid var(--app-border)", padding: "1px 6px", borderRadius: 4, textDecoration: "none" }}
                      title={`Email ${clientName}`}
                    >
                      <Mail size={11} /> Email
                    </a>
                  )}
                  <span>·</span>
                  <span>
                    Case Ref:{" "}
                    <strong style={{ fontFamily: "monospace", color: "var(--app-ink)" }}>
                      {selectedMatter.case_number || "Filing Pending"}
                    </strong>
                  </span>
                  <span>·</span>
                  <span>
                    Opponent:{" "}
                    <strong>{selectedMatter.opponent_name || "N/A"}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="detail-hero-actions">
              <button
                className="primary-button small"
                onClick={() => onEditMatter(selectedMatter)}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 32, fontSize: 12 }}
                title="Edit matter details"
              >
                <Edit2 size={13} /> Edit Matter
              </button>
            </div>
          </div>

    {/* Inline Edit Alert Banner */ }
  {
    isEditing360 && (
      <div
        style={{
          background: Object.keys(editDraftErrors).length > 0 ? "#fef2f2" : "linear-gradient(90deg, #ecfdf5 0%, #f0fdf4 100%)",
          border: Object.keys(editDraftErrors).length > 0 ? "1px solid #f87171" : "1px solid #6ee7b7",
          borderRadius: 8,
          padding: "10px 18px",
          margin: "0 20px 14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          boxShadow: "0 1px 3px rgba(16, 34, 55, 0.05)"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: "50%", background: Object.keys(editDraftErrors).length > 0 ? "#fee2e2" : "#d1fae5", display: "flex", alignItems: "center", justifyContent: "center", color: Object.keys(editDraftErrors).length > 0 ? "#dc2626" : "var(--app-teal)" }}>
            {Object.keys(editDraftErrors).length > 0 ? <AlertCircle size={15} /> : <Edit3 size={15} />}
          </div>
          <div>
            <strong style={{ fontSize: 13, color: Object.keys(editDraftErrors).length > 0 ? "#b91c1c" : "#065f46" }}>
              {Object.keys(editDraftErrors).length > 0 ? "Validation Warning" : "Matter 360 Inline Edit Mode Active"}
            </strong>
            <div style={{ fontSize: 11, color: Object.keys(editDraftErrors).length > 0 ? "#991b1b" : "#047857" }}>
              {Object.keys(editDraftErrors).length > 0
                ? "Please provide a valid Matter Title before saving."
                : "Edit all matter fields directly across cards below (Title, Client, Practice Area, Court Forum, Case No., Opponent, Roznama Dates, Next Action, Parameters). Click 'Save 360' when done."}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="secondary-button small"
            onClick={cancelEditing360}
            disabled={isSaving360}
            style={{ height: 30, fontSize: 12 }}
          >
            <X size={13} /> Cancel
          </button>
          <button
            type="button"
            className="primary-button small"
            onClick={saveEditing360}
            disabled={isSaving360}
            style={{ height: 30, fontSize: 12, background: "var(--app-teal)", borderColor: "var(--app-teal)" }}
          >
            <Check size={13} /> {isSaving360 ? "Saving..." : "Save 360 Changes"}
          </button>
        </div>
      </div>
    )
  }

  {/* Quick Metrics Bar (Matches Client 360) */ }
  <div className="detail-stat-row client-360-metric-bar" style={{ padding: "16px 20px 0", marginBottom: 0 }}>
    <div className="module-metric">
      <span>Practice Area & Forum</span>
      {isEditing360 ? (
        <div style={{ marginTop: 2 }}>
          <input
            value={editDraft.court_forum || ""}
            onChange={(e) => updateDraftField("court_forum", e.target.value)}
            placeholder="Court forum / Hall"
            style={{ width: "100%", height: 24, fontSize: 11.5, borderRadius: 4, border: "1px solid var(--app-border)", padding: "0 6px" }}
          />
          <small style={{ color: "var(--app-muted)", display: "block", marginTop: 2 }}>{editDraft.practice_area || selectedMatter.practice_area}</small>
        </div>
      ) : (
        <>
          <strong style={{ fontSize: 14 }}>{selectedMatter.practice_area}</strong>
          <small>{selectedMatter.court_forum || "District Court Pune"}</small>
        </>
      )}
    </div>
    <div className="module-metric">
      <span>Case Reference</span>
      {isEditing360 ? (
        <div style={{ marginTop: 2 }}>
          <input
            value={editDraft.case_type || ""}
            onChange={(e) => updateDraftField("case_type", e.target.value)}
            placeholder="Case type (e.g. Regular Suit)"
            style={{ width: "100%", height: 24, fontSize: 11.5, borderRadius: 4, border: "1px solid var(--app-border)", padding: "0 6px" }}
          />
          <small style={{ color: "var(--app-muted)", display: "block", marginTop: 2, fontFamily: "monospace" }}>{editDraft.case_number || "Filing Pending"}</small>
        </div>
      ) : (
        <>
          <strong style={{ fontSize: 14, fontFamily: "monospace" }}>{selectedMatter.case_number || "Filing Pending"}</strong>
          <small>{selectedMatter.case_type || "Court matter"}</small>
        </>
      )}
    </div>
    <div className="module-metric">
      <span>Primary Client</span>
      {isEditing360 ? (
        <div style={{ marginTop: 4 }}>
          <SearchableSelect
            options={clientOptions}
            value={editDraft.client_id || selectedMatter.client_id}
            onChange={(newCid) => updateDraftField("client_id", newCid)}
            placeholder="Select client..."
            searchPlaceholder="Search 1,000s of clients by name, phone, email..."
            itemName="clients"
            triggerStyle={{
              minHeight: 28,
              height: 28,
              padding: "0 8px",
              fontSize: 11.5,
              borderRadius: 6
            }}
            popoverWidth={280}
          />
          <small style={{ color: "var(--app-muted)", display: "block", marginTop: 2 }}>Client linked</small>
        </div>
      ) : (
        <>
          <strong style={{ fontSize: 14 }}>{clientName}</strong>
          <small>{selectedMatter.opponent_name ? `Opponent: ${selectedMatter.opponent_name}` : "Client verified"}</small>
        </>
      )}
    </div>
    <div className="module-metric">
      <span>Connected Docket</span>
      <strong style={{ fontSize: 14, color: "var(--app-teal)" }}>
        {linkedProceedings.length} proceedings · {linkedTasks.length} tasks
      </strong>
      <small>{linkedDocs.length} vault documents</small>
    </div>
  </div>

  {/* Interactive Lifecycle Stages Tracker */ }
  <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--app-border)", background: "#fbfcfc" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
      <div>
        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)", letterSpacing: "0.04em", textTransform: "uppercase" }}>
          ⚖️ Case Lifecycle Stages & Progress ({stages.length} Stages)
        </span>
        <span style={{ fontSize: 11, color: "var(--app-muted)", marginLeft: 8 }}>
          Click any step to advance or update stage
        </span>
      </div>
      <span style={{ fontSize: 11, color: "var(--app-teal)", fontWeight: 700, background: "var(--app-teal-soft)", padding: "2px 8px", borderRadius: 4 }}>
        Active: {selectedMatter.current_stage || stages[0]}
      </span>
    </div>
    <div className="matter-stages-scroll-row" style={{ display: "flex", alignItems: "center", gap: 6, overflowX: "auto", paddingBottom: 6 }}>
      {stages.map((stg, idx) => {
        const isCompleted = currentStageIdx > idx;
        const isCurrent = currentStageIdx === idx;
        return (
          <button
            key={stg}
            type="button"
            onClick={() => onUpdateStage && onUpdateStage(selectedMatter, stg)}
            title={`Click to set stage to: "${stg}"`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 10px",
              borderRadius: 6,
              border: isCurrent ? "1.5px solid var(--app-teal)" : "1px solid var(--app-border)",
              background: isCurrent ? "var(--app-teal-soft)" : isCompleted ? "#e8f5e9" : "white",
              color: isCurrent ? "var(--app-teal)" : isCompleted ? "#2e7d32" : "var(--app-slate)",
              fontSize: 11,
              fontWeight: isCurrent ? 700 : 500,
              cursor: "pointer",
              whiteSpace: "nowrap",
              transition: "all 0.15s ease"
            }}
          >
            <span style={{
              width: 18,
              height: 18,
              borderRadius: "50%",
              background: isCurrent ? "var(--app-teal)" : isCompleted ? "#2e7d32" : "var(--app-canvas)",
              color: isCurrent || isCompleted ? "white" : "var(--app-slate)",
              display: "inline-grid",
              placeItems: "center",
              fontSize: 9,
              fontWeight: 700
            }}>
              {isCompleted ? "✓" : idx + 1}
            </span>
            <span>{stg}</span>
            {idx < stages.length - 1 && <span style={{ color: "#b0bec5", marginLeft: 4 }}>→</span>}
          </button>
        );
      })}
    </div>
  </div>

  {/* Interactive Stage Requirements & Triggers Guide */ }
  {
    (() => {
      const activeStageName = selectedMatter.current_stage || stages[0];
      const stageInfo = getStageDetails(selectedMatter.practice_area, activeStageName);
      const nextStage = currentStageIdx < stages.length - 1 ? stages[currentStageIdx + 1] : null;

      return (
        <div style={{
          padding: "16px 20px",
          borderBottom: "1px solid var(--app-border)",
          background: "#ffffff"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap", marginBottom: 12 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--app-ink)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6
                }}>
                  <span style={{
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    background: "var(--app-teal)",
                    color: "white",
                    display: "inline-grid",
                    placeItems: "center",
                    fontSize: 10,
                    fontWeight: 700
                  }}>
                    {currentStageIdx + 1}
                  </span>
                  Stage {currentStageIdx + 1} of {stages.length}: {activeStageName}
                </span>
                <span style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: "var(--app-teal)",
                  background: "var(--app-teal-soft)",
                  padding: "2px 8px",
                  borderRadius: 4,
                  border: "1px solid #c8e8e4"
                }}>
                  {stageInfo.rule}
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--app-slate)", lineHeight: 1.4 }}>
                {stageInfo.objective}
              </p>
            </div>

            {nextStage && (
              <button
                type="button"
                className="primary-button small"
                onClick={() => onUpdateStage && onUpdateStage(selectedMatter, nextStage)}
                title={`Complete this phase and advance to "${nextStage}"`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "7px 14px",
                  borderRadius: 7,
                  fontSize: 12,
                  fontWeight: 600,
                  whiteSpace: "nowrap"
                }}
              >
                <span>Advance to Next Stage ({nextStage})</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12 }}>
            {/* Deliverables Checklist */}
            <div style={{ background: "var(--app-canvas)", padding: "12px 14px", borderRadius: 8, border: "1px solid var(--app-border)" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-slate)", textTransform: "uppercase", letterSpacing: "0.05em", display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <CheckSquare size={13} color="var(--app-teal)" /> Phase Completion Deliverables
              </span>
              <div style={{ display: "grid", gap: 6 }}>
                {stageInfo.requirements.map((req, rIdx) => (
                  <div key={rIdx} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 11.5, color: "var(--app-ink)", lineHeight: 1.35 }}>
                    <span style={{ color: "var(--app-teal)", fontWeight: 700, flexShrink: 0, marginTop: 1 }}>•</span>
                    <span>{req}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Trigger to Next Phase */}
            <div style={{ background: "#f0fdfa", padding: "12px 14px", borderRadius: 8, border: "1px solid #ccfbf1" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-teal)", textTransform: "uppercase", letterSpacing: "0.05em", display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <Sparkles size={13} color="var(--app-teal)" /> Trigger for Next Stage Transition
              </span>
              <p style={{ margin: 0, fontSize: 11.5, color: "#115e59", lineHeight: 1.45 }}>
                {stageInfo.triggerNext}
              </p>
              <div style={{ marginTop: 10, fontSize: 11, color: "var(--app-muted)", borderTop: "1px dashed #99f6e4", paddingTop: 8 }}>
                💡 <strong>How to trigger:</strong> Once deliverables are completed in court or chamber, click the <em>Advance to Next Stage</em> button or record the court outcome.
              </div>
            </div>
          </div>
        </div>
      );
    })()
  }

  <div className="client-360-columns matter-360-columns" style={{ padding: "16px 20px 24px", display: "grid", gap: 16 }}>
    {/* Left Column: Practice Parameters, Case Theory & Connected Land Parcels */}
    <div style={{ display: "grid", gap: 16 }}>
      {/* Specialized Practice Parameters Card */}
      <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 16 }}>
        <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13 }}>
            <BriefcaseBusiness size={16} color="var(--app-teal)" />
            <span>{isEditing360 ? (editDraft.practice_area || selectedMatter.practice_area) : selectedMatter.practice_area} — Case Parameters & Intake Record</span>
          </div>
          {!isEditing360 && (
            <button
              type="button"
              className="ghost-button small"
              onClick={startEditing360}
              style={{ fontSize: 11, color: "var(--app-teal)", padding: "2px 7px", display: "inline-flex", alignItems: "center", gap: 3 }}
              title="Edit case parameters inline"
            >
              <Edit3 size={11} /> Edit
            </button>
          )}
        </div>

        {/* Civil litigation */}
        {(isEditing360 ? (editDraft.practice_area || selectedMatter.practice_area) : selectedMatter.practice_area) === "Civil litigation" && (
          isEditing360 ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12 }}>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Plaint Valuation</span>
                <input
                  value={editCaseDetails.plaint_valuation || ""}
                  onChange={(e) => updateCaseDetailField("plaint_valuation", e.target.value)}
                  placeholder="e.g. ₹ 45,00,000"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Interim Injunction (Exhibit 5)</span>
                <select
                  value={editCaseDetails.interim_injunction_status || "Pending Exhibit 5"}
                  onChange={(e) => updateCaseDetailField("interim_injunction_status", e.target.value)}
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", background: "white", boxSizing: "border-box" }}
                >
                  <option value="Pending Exhibit 5">Pending Exhibit 5</option>
                  <option value="Status Quo Granted (Exh 5)">Status Quo Granted (Exh 5)</option>
                  <option value="Interim Injunction Granted">Interim Injunction Granted</option>
                  <option value="Ex-parte Injunction Active">Ex-parte Injunction Active</option>
                  <option value="Exhibit 5 Rejected">Exhibit 5 Rejected</option>
                </select>
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Relief Sought / Prayer</span>
                <textarea
                  value={editCaseDetails.relief_sought || ""}
                  onChange={(e) => updateCaseDetailField("relief_sought", e.target.value)}
                  placeholder="e.g. Declaration of ancestral title & perpetual injunction against illegal alienation"
                  rows={2}
                  style={{ width: "100%", fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "8px", boxSizing: "border-box", resize: "vertical" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Opponent Advocate</span>
                <input
                  value={editCaseDetails.opponent_advocate || ""}
                  onChange={(e) => updateCaseDetailField("opponent_advocate", e.target.value)}
                  placeholder="e.g. Adv. V. S. Joshi"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Court Forum</span>
                <input
                  value={editDraft.court_forum || ""}
                  onChange={(e) => updateDraftField("court_forum", e.target.value)}
                  placeholder="e.g. Civil Court Senior Division, Pune"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12 }}>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Plaint Valuation</small>
                <strong style={{ fontSize: 13, color: "var(--app-ink)" }}>{caseDetails.plaint_valuation || "Valuation pending"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Interim Injunction (Exhibit 5)</small>
                <strong style={{ fontSize: 13, color: "var(--app-teal)" }}>{caseDetails.interim_injunction_status || "Pending Exhibit 5"}</strong>
              </div>
              <div style={{ gridColumn: "1 / -1", background: "#f8fbfb", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Relief Sought / Prayer</small>
                <div style={{ fontSize: 12, color: "var(--app-slate)", marginTop: 2 }}>{caseDetails.relief_sought || "Declaration and perpetual injunction"}</div>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Opponent Advocate</small>
                <strong style={{ fontSize: 12 }}>{caseDetails.opponent_advocate || "None on record"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Court Forum</small>
                <strong style={{ fontSize: 12 }}>{selectedMatter.court_forum || "Civil Court Senior Division, Pune"}</strong>
              </div>
            </div>
          )
        )}

        {/* Criminal / Bail */}
        {(isEditing360 ? (editDraft.practice_area || selectedMatter.practice_area) : selectedMatter.practice_area) === "Criminal / Bail" && (
          isEditing360 ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12 }}>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Police Station</span>
                <input
                  value={editCaseDetails.police_station || ""}
                  onChange={(e) => updateCaseDetailField("police_station", e.target.value)}
                  placeholder="e.g. Shivajinagar Police Station"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>FIR No. & Year</span>
                <input
                  value={editCaseDetails.fir_number || ""}
                  onChange={(e) => updateCaseDetailField("fir_number", e.target.value)}
                  placeholder="e.g. 142/2026"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", fontFamily: "monospace", boxSizing: "border-box" }}
                />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Penal Sections (IPC / BNS)</span>
                <input
                  value={editCaseDetails.ipc_bns_sections || ""}
                  onChange={(e) => updateCaseDetailField("ipc_bns_sections", e.target.value)}
                  placeholder="e.g. Sec 420, 406, 34 IPC / Sec 318, 316 BNS"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", fontFamily: "monospace", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Detention Facility</span>
                <input
                  value={editCaseDetails.detention_facility || ""}
                  onChange={(e) => updateCaseDetailField("detention_facility", e.target.value)}
                  placeholder="e.g. Yerwada Central Prison, Pune"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Custody Status</span>
                <select
                  value={editCaseDetails.custody_status || "In Judicial Custody"}
                  onChange={(e) => updateCaseDetailField("custody_status", e.target.value)}
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", background: "white", boxSizing: "border-box" }}
                >
                  <option value="In Judicial Custody">In Judicial Custody</option>
                  <option value="In Police Custody (PCR)">In Police Custody (PCR)</option>
                  <option value="Bail Granted - Released">Bail Granted - Released</option>
                  <option value="Anticipatory Protection">Anticipatory Protection</option>
                  <option value="Not Arrested">Not Arrested</option>
                </select>
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Provisional Bail Bond</span>
                <input
                  value={editCaseDetails.bail_bond_amount || ""}
                  onChange={(e) => updateCaseDetailField("bail_bond_amount", e.target.value)}
                  placeholder="e.g. ₹50,000 Solvent Bond"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Surety Solvency Status</span>
                <select
                  value={editCaseDetails.surety_status || "Local Surety Verified"}
                  onChange={(e) => updateCaseDetailField("surety_status", e.target.value)}
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", background: "white", boxSizing: "border-box" }}
                >
                  <option value="Local Surety Verified">Local Surety Verified</option>
                  <option value="Surety Verification Pending">Surety Verification Pending</option>
                  <option value="Cash Bail Permitted">Cash Bail Permitted</option>
                </select>
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Court Forum</span>
                <input
                  value={editDraft.court_forum || ""}
                  onChange={(e) => updateDraftField("court_forum", e.target.value)}
                  placeholder="e.g. Pune District & Sessions Court"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12 }}>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Police Station</small>
                <strong style={{ fontSize: 13 }}>{caseDetails.police_station || "Jurisdictional PS"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>FIR No. & Year</small>
                <strong style={{ fontSize: 13, fontFamily: "monospace" }}>{caseDetails.fir_number || "Awaited"}</strong>
              </div>
              <div style={{ gridColumn: "1 / -1", background: "#f8fbfb", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Penal Sections (IPC / BNS)</small>
                <strong style={{ fontSize: 12, color: "var(--app-ink)", fontFamily: "monospace" }}>{caseDetails.ipc_bns_sections || "Sections recorded"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Detention Facility</small>
                <strong style={{ fontSize: 12, color: "var(--app-ink)" }}>{caseDetails.detention_facility || "Yerwada Central Prison"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Surety Solvency</small>
                <span className="status-chip teal small" style={{ fontWeight: 600 }}>{caseDetails.surety_status || "Local Surety Verified"}</span>
              </div>
              <div style={{ gridColumn: "1 / -1", background: "#f8fbfb", padding: "10px 12px", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <small style={{ color: "var(--app-muted)", display: "block" }}>Provisional Bail Bond</small>
                  <strong style={{ color: "var(--app-teal)", fontFamily: "monospace", fontSize: 13 }}>{caseDetails.bail_bond_amount || "₹50,000 Solvent Bond"}</strong>
                </div>
                <span className="status-chip coral small" style={{ fontWeight: 600 }}>{caseDetails.custody_status || "In Judicial Custody"}</span>
              </div>
            </div>
          )
        )}

        {/* Revenue / Land */}
        {(isEditing360 ? (editDraft.practice_area || selectedMatter.practice_area) : selectedMatter.practice_area) === "Revenue / Land" && (
          isEditing360 ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12 }}>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Survey / Gat / CTS No.</span>
                <input
                  value={editCaseDetails.survey_gat_number || ""}
                  onChange={(e) => updateCaseDetailField("survey_gat_number", e.target.value)}
                  placeholder="e.g. Gat No. 48/2, CTS 109"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Village & Taluka</span>
                <input
                  value={editCaseDetails.village_taluka || ""}
                  onChange={(e) => updateCaseDetailField("village_taluka", e.target.value)}
                  placeholder="e.g. Wakad, Mulshi / Haveli"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Ferfar / Mutation Entry</span>
                <input
                  value={editCaseDetails.ferfar_number || ""}
                  onChange={(e) => updateCaseDetailField("ferfar_number", e.target.value)}
                  placeholder="e.g. Mutation Entry No. 1042"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Revenue Authority</span>
                <input
                  value={editCaseDetails.revenue_authority || ""}
                  onChange={(e) => updateCaseDetailField("revenue_authority", e.target.value)}
                  placeholder="e.g. Sub-Divisional Officer (SDO) Haveli"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12 }}>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Survey / Gat / CTS No.</small>
                <strong style={{ fontSize: 13 }}>{caseDetails.survey_gat_number || "Parcel recorded"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Village & Taluka</small>
                <strong style={{ fontSize: 13 }}>{caseDetails.village_taluka || "Haveli, Pune"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Ferfar / Mutation Entry</small>
                <strong style={{ fontSize: 12 }}>{caseDetails.ferfar_number || "Mutation entry"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Revenue Authority</small>
                <strong style={{ fontSize: 12 }}>{caseDetails.revenue_authority || "Sub-Divisional Officer (SDO)"}</strong>
              </div>
            </div>
          )
        )}

        {/* Property documentation */}
        {(isEditing360 ? (editDraft.practice_area || selectedMatter.practice_area) : selectedMatter.practice_area) === "Property documentation" && (
          isEditing360 ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12 }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Property Description</span>
                <textarea
                  value={editCaseDetails.property_description || ""}
                  onChange={(e) => updateCaseDetailField("property_description", e.target.value)}
                  placeholder="e.g. Flat 402, Shivajinagar Residency, FC Road, Pune"
                  rows={2}
                  style={{ width: "100%", fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "8px", boxSizing: "border-box", resize: "vertical" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Search Period</span>
                <input
                  value={editCaseDetails.search_period || ""}
                  onChange={(e) => updateCaseDetailField("search_period", e.target.value)}
                  placeholder="e.g. 30 Years (1996 - 2026)"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Valuation & Stamp Duty</span>
                <input
                  value={editCaseDetails.market_value_stamp_duty || ""}
                  onChange={(e) => updateCaseDetailField("market_value_stamp_duty", e.target.value)}
                  placeholder="e.g. Valuation: ₹85,00,000 | Duty: ₹5,10,000"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12 }}>
              <div style={{ gridColumn: "1 / -1", background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Property Description</small>
                <strong style={{ fontSize: 13 }}>{caseDetails.property_description || "Property description"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Search Period</small>
                <strong style={{ fontSize: 12 }}>{caseDetails.search_period || "30 Years (1996 - 2026)"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Valuation & Stamp Duty</small>
                <strong style={{ fontSize: 12 }}>{caseDetails.market_value_stamp_duty || "Valuation recorded"}</strong>
              </div>
            </div>
          )
        )}

        {/* Family / Succession */}
        {(isEditing360 ? (editDraft.practice_area || selectedMatter.practice_area) : selectedMatter.practice_area) === "Family / Succession" && (
          isEditing360 ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12 }}>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Opponent / Spouse</span>
                <input
                  value={editDraft.opponent_name || ""}
                  onChange={(e) => updateDraftField("opponent_name", e.target.value)}
                  placeholder="e.g. Spouse Name"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Marriage Date</span>
                <input
                  type="date"
                  value={editCaseDetails.marriage_date ? editCaseDetails.marriage_date.slice(0, 10) : ""}
                  onChange={(e) => updateCaseDetailField("marriage_date", e.target.value)}
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Minor Children Details</span>
                <input
                  value={editCaseDetails.children_details || ""}
                  onChange={(e) => updateCaseDetailField("children_details", e.target.value)}
                  placeholder="e.g. 1 Child (Son, age 6)"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Maintenance Claim / Order</span>
                <input
                  value={editCaseDetails.maintenance_claimed || ""}
                  onChange={(e) => updateCaseDetailField("maintenance_claimed", e.target.value)}
                  placeholder="e.g. ₹25,000 / month under Sec 125 CrPC"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12 }}>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Opponent / Spouse</small>
                <strong style={{ fontSize: 13 }}>{selectedMatter.opponent_name || "Spouse name"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Marriage Date</small>
                <strong style={{ fontSize: 13 }}>{caseDetails.marriage_date || "Not recorded"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Minor Children</small>
                <strong style={{ fontSize: 12 }}>{caseDetails.children_details || "None recorded"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Maintenance Claim / Order</small>
                <strong style={{ fontSize: 12, color: "var(--app-teal)" }}>{caseDetails.maintenance_claimed || "₹25,000 / mo"}</strong>
              </div>
            </div>
          )
        )}

        {/* Commercial / Arbitration */}
        {(isEditing360 ? (editDraft.practice_area || selectedMatter.practice_area) : selectedMatter.practice_area) === "Commercial / Arbitration" && (
          isEditing360 ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12 }}>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Dispute Claim Amount</span>
                <input
                  value={editCaseDetails.claim_amount || ""}
                  onChange={(e) => updateCaseDetailField("claim_amount", e.target.value)}
                  placeholder="e.g. ₹ 45,00,000"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Contract Reference</span>
                <input
                  value={editCaseDetails.contract_ref || ""}
                  onChange={(e) => updateCaseDetailField("contract_ref", e.target.value)}
                  placeholder="e.g. Master Service Agreement dated 12/03/2024"
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Statutory Notice Expiry</span>
                <input
                  type="date"
                  value={editCaseDetails.statutory_notice_date ? editCaseDetails.statutory_notice_date.slice(0, 10) : ""}
                  onChange={(e) => updateCaseDetailField("statutory_notice_date", e.target.value)}
                  style={{ width: "100%", height: 32, fontSize: 12, borderRadius: 6, border: "1px solid var(--app-border)", padding: "0 8px", boxSizing: "border-box" }}
                />
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 12 }}>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Dispute Claim Amount</small>
                <strong style={{ fontSize: 13, color: "var(--app-ink)" }}>{caseDetails.claim_amount || "Claim valuation"}</strong>
              </div>
              <div style={{ background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Contract Reference</small>
                <strong style={{ fontSize: 12 }}>{caseDetails.contract_ref || "Master Agreement"}</strong>
              </div>
              <div style={{ gridColumn: "1 / -1", background: "#f8fbfb", padding: "10px 12px", borderRadius: 8 }}>
                <small style={{ color: "var(--app-muted)", display: "block" }}>Statutory Notice Expiry</small>
                <strong style={{ fontSize: 12 }}>{caseDetails.statutory_notice_date || "Notice issued"}</strong>
              </div>
            </div>
          )
        )}
      </div>
              {/* Card 3: Case Theory, Chamber Strategy & Legal Notes */}
              <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 16 }}>
                <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13 }}>
                    <FileSpreadsheet size={16} color="var(--app-teal)" />
                    <span>Case Theory, Chamber Strategy & Legal Notes</span>
                  </div>
                  {!isEditing360 && (
                    <button
                      type="button"
                      className="ghost-button small"
                      onClick={startEditing360}
                      style={{ fontSize: 11, color: "var(--app-teal)", padding: "2px 7px", display: "inline-flex", alignItems: "center", gap: 3 }}
                      title="Edit case theory and strategy notes inline"
                    >
                      <Edit3 size={11} /> Edit
                    </button>
                  )}
                </div>

                {isEditing360 ? (
                  <div>
                    <textarea
                      value={editCaseDetails.case_theory || ""}
                      onChange={(e) => updateCaseDetailField("case_theory", e.target.value)}
                      placeholder="Record chamber case theory, legal merits, grounds for injunction/bail, evidence chronology, statutory citations, and confidential advocate notes..."
                      rows={4}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: 8,
                        border: "1px solid var(--app-border)",
                        fontSize: 12,
                        lineHeight: 1.5,
                        resize: "vertical",
                        boxSizing: "border-box"
                      }}
                    />
                    <small style={{ color: "var(--app-muted)", display: "block", marginTop: 4, fontSize: 11 }}>
                      🔒 Confidential chamber deliberative strategy protected under Section 126 of the Indian Evidence Act.
                    </small>
                  </div>
                ) : (
                  <div style={{ background: "var(--app-canvas)", padding: "12px 14px", borderRadius: 8, border: "1px solid var(--app-border)" }}>
                    {(caseDetails.case_theory || caseDetails.notes) ? (
                      <p style={{ margin: 0, fontSize: 12, color: "var(--app-ink)", lineHeight: 1.55, whiteSpace: "pre-wrap" }}>
                        {caseDetails.case_theory || caseDetails.notes}
                      </p>
                    ) : (
                      <div style={{ color: "var(--app-muted)", fontSize: 12, fontStyle: "italic" }}>
                        No case theory or strategy notes recorded yet. Use <strong>Edit Matter</strong> above to document chamber deliberative grounds, injunction arguments, or evidence points.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Connected Properties & Land Parcels */}
              <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 16 }}>
                <SectionTitle icon={Landmark} title={`Connected land & property parcels (${linkedProperties.length})`} action="Add parcel" onAction={() => handleOpenAddParcel(selectedMatter.id)} />
                <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
                  {linkedProperties.length === 0 ? (
                    <div style={{ color: "var(--app-muted)", fontSize: 11 }}>No specific land parcels linked to this matter.</div>
                  ) : (
                    linkedProperties.map((prop) => (
                      <div className="detail-list-card" key={prop.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", border: "1px solid var(--app-border)", borderRadius: 8, background: "white" }}>
                        <div>
                          <strong style={{ fontSize: 12, color: "var(--app-ink)" }}>{prop.title}</strong>
                          <span style={{ display: "block", fontSize: 10, color: "var(--app-muted)" }}>{prop.ref} · {prop.loc}</span>
                          <div style={{ display: "flex", gap: 5, marginTop: 6, flexWrap: "wrap" }}>
                            {prop.docs.map((d: string, i: number) => (
                              <button
                                key={i}
                                type="button"
                                style={{ fontSize: 9, background: "var(--app-teal-soft)", border: "1px solid rgba(15,118,110,0.15)", padding: "2px 8px", borderRadius: 4, color: "var(--app-teal)", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                                onClick={() => {
                                  const matchingDoc = documents.find((doc) => doc.name.toLowerCase().includes(d.toLowerCase()) || doc.name.toLowerCase().includes("title"));
                                  if (matchingDoc && onPreviewDoc) {
                                    onPreviewDoc(matchingDoc);
                                  } else {
                                    handleOpenTitleChain(prop);
                                  }
                                }}
                                title={`Inspect ${d} in title chain`}
                              >
                                <FileText size={10} /> {d}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span className={`status-chip ${prop.status === "verified" || prop.status === "Search cleared" ? "teal" : prop.status === "Evidence collected" ? "indigo" : "gold"}`} style={{ fontSize: 10 }}>
                            {prop.status}
                          </span>
                          <button
                            type="button"
                            className="secondary-button small"
                            onClick={() => handleOpenTitleChain(prop)}
                            style={{ fontSize: 10, padding: "3px 8px", display: "inline-flex", alignItems: "center", gap: 4 }}
                            title="Inspect title chain"
                          >
                            Chain <ArrowUpRight size={11} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Court Proceedings, Tasks & Actions, Case Documents Vault */}
            <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
              {/* Connected Proceedings */}
              <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 16 }}>
                <SectionTitle icon={Gavel} title={`Connected proceedings (${linkedProceedings.length})`} action="Add proceeding" onAction={() => onAddProceeding && onAddProceeding(selectedMatter?.id)} />
                <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
                  {linkedProceedings.length === 0 ? (
                    <div style={{ color: "var(--app-muted)", fontSize: 11 }}>No court proceedings registered for this matter yet.</div>
                  ) : (
                    linkedProceedings.map((p) => (
                      <div className="detail-list-card" key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", border: "1px solid var(--app-border)", borderRadius: 8, background: "white" }}>
                        <div>
                          <strong>{p.title}</strong>
                          <span style={{ display: "block", fontSize: 10, color: "var(--app-muted)" }}>{p.forum} · {p.reference || "No ref"}</span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span className="status-chip coral">{p.status}</span>
                          {onRecordHearing && (
                            <button className="ghost-button small" onClick={() => onRecordHearing(selectedMatter?.id, p.id)} style={{ fontSize: 10 }}>
                              Record outcome
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Tasks & Work Plan */}
              <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 16 }}>
                <SectionTitle icon={ListChecks} title={`Tasks & actions (${linkedTasks.length})`} action="Add task" onAction={() => onAddTask && onAddTask(selectedMatter?.id)} />
                <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
                  {linkedTasks.length === 0 ? (
                    <div style={{ color: "var(--app-muted)", fontSize: 11 }}>No pending tasks for this matter.</div>
                  ) : (
                    linkedTasks.map((t) => {
                      const overdueInfo = getTaskOverdueInfo(t);
                      return (
                        <div
                          key={t.id}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "9px 12px",
                            background: overdueInfo.isOverdue ? "#fffcfc" : "var(--app-canvas)",
                            border: overdueInfo.isOverdue ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                            borderLeft: overdueInfo.isOverdue ? "4px solid #dc2626" : "1px solid var(--app-border)",
                            borderRadius: 8,
                            fontSize: 11,
                            cursor: "pointer",
                            transition: "all 0.15s ease",
                            boxShadow: overdueInfo.isOverdue ? "0 2px 8px rgba(220, 38, 38, 0.12)" : undefined
                          }}
                          onClick={() => onOpenTask && onOpenTask(t.id)}
                          title={`Click to view or edit task${overdueInfo.isOverdue ? ` (${overdueInfo.label})` : ""}`}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1 }}>
                            <Circle size={14} color={t.status === "Completed" ? "var(--app-teal)" : overdueInfo.isOverdue ? "#dc2626" : "var(--app-slate)"} style={{ flexShrink: 0 }} />
                            <div style={{ minWidth: 0 }}>
                              <strong style={{ fontSize: 12, color: overdueInfo.isOverdue ? "#7f1d1d" : "var(--app-ink)", textDecoration: t.status === "Completed" ? "line-through" : "none", wordBreak: "break-word", lineHeight: 1.35, display: "block" }}>
                                {t.title}
                              </strong>
                              {overdueInfo.isOverdue ? (
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: "#991b1b", fontSize: 10, fontWeight: 700, marginTop: 2 }}>
                                  <AlertTriangle size={10} color="#dc2626" /> {overdueInfo.label} (Due: {t.due})
                                </span>
                              ) : t.due ? (
                                <span style={{ color: "var(--app-muted)", fontSize: 10 }}>Due: {t.due}</span>
                              ) : null}
                            </div>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                            <span className={`priority-pill ${t.priority.toLowerCase()}`} style={{ fontSize: 9, padding: "2px 6px" }}>
                              {t.priority}
                            </span>
                            <span className={`status-chip small ${t.status === "Completed" ? "teal" : t.status === "Blocked" ? "coral" : t.status === "In progress" ? "amber" : "slate"}`}>
                              {t.status}
                            </span>
                            <button
                              type="button"
                              className="ghost-button small"
                              style={{ height: 26, width: 26, padding: 0, display: "grid", placeItems: "center" }}
                              onClick={(e) => { e.stopPropagation(); onOpenTask && onOpenTask(t.id); }}
                              title="Edit task"
                            >
                              <Edit2 size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Case Documents */}
              <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 16 }}>
                <SectionTitle icon={FileText} title={`Case documents (${linkedDocs.length})`} action="Upload document" onAction={() => onUploadDoc && onUploadDoc(selectedMatter?.id)} />
                <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
                  {linkedDocs.length === 0 ? (
                    <div style={{ color: "var(--app-muted)", fontSize: 11 }}>No documents uploaded yet.</div>
                  ) : (
                    linkedDocs.map((d) => (
                      <div
                        key={d.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "9px 12px",
                          border: "1px solid var(--app-border)",
                          borderRadius: 8,
                          background: "white",
                          fontSize: 11,
                          cursor: "pointer",
                          transition: "all 0.15s ease"
                        }}
                        onClick={() => onPreviewDoc && onPreviewDoc(d)}
                        title="Click to preview document"
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1 }}>
                          <FileText size={15} style={{ color: "var(--app-teal)", flexShrink: 0 }} />
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ display: "block", fontSize: 12, color: "var(--app-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {d.name}
                            </strong>
                            <small style={{ color: "var(--app-muted)", fontSize: 10 }}>
                              v{d.version} · {(d.size_bytes / 1024).toFixed(1)} KB · {d.state === "review" ? "Awaiting advocate approval" : d.state === "approved" ? "Approved for filing" : d.state === "final" ? "Final court record" : d.state}
                            </small>
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                          {/* Interactive Workflow Status Pill */}
                          <select
                            value={d.state}
                            onChange={(e) => onUpdateDocState && onUpdateDocState(d.id, e.target.value)}
                            className={`status-chip small ${d.state === "final" || d.state === "approved" ? "teal" : d.state === "review" ? "coral" : "amber"}`}
                            style={{
                              cursor: "pointer",
                              border: 0,
                              outline: "none",
                              fontWeight: 600,
                              fontSize: 10,
                              padding: "2px 6px"
                            }}
                            title="Click to change document approval status"
                          >
                            <option value="draft">Draft</option>
                            <option value="review">Under Review</option>
                            <option value="approved">Approved</option>
                            <option value="final">Final</option>
                            <option value="certified_copy">Certified</option>
                          </select>

                          {/* 1-Click Quick Approve Button */}
                          {(d.state === "review" || d.state === "draft") && onApproveDoc && (
                            <button
                              type="button"
                              className="primary-button small"
                              style={{
                                height: 28,
                                padding: "0 10px",
                                fontSize: 11,
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                background: "var(--app-teal)",
                                color: "white"
                              }}
                              onClick={() => onApproveDoc(d.id)}
                              title="1-Click Approve document and mark ready for court filing"
                            >
                              <CheckCircle2 size={12} /> Approve
                            </button>
                          )}

                          {/* Dedicated Preview Button */}
                          <button
                            type="button"
                            className="secondary-button small"
                            style={{ height: 28, padding: "0 8px", fontSize: 11, display: "inline-flex", alignItems: "center", gap: 4 }}
                            onClick={() => onPreviewDoc && onPreviewDoc(d)}
                            title="Preview document"
                          >
                            <Eye size={12} /> Preview
                          </button>

                          {/* Download Button */}
                          <button
                            type="button"
                            className="ghost-button small"
                            style={{ height: 28, width: 28, padding: 0, display: "inline-grid", placeItems: "center" }}
                            onClick={() => onDownloadDoc && onDownloadDoc(d)}
                            title="Download document"
                          >
                            <Download size={13} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Inline Edit Bottom Action Bar */}
            {isEditing360 && (
              <div
                style={{
                  gridColumn: "1 / -1",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "14px 20px",
                  background: "#f0fdf4",
                  border: "1px solid #86efac",
                  borderRadius: 10,
                  marginTop: 8,
                  boxShadow: "0 2px 8px rgba(16, 34, 55, 0.05)",
                  flexWrap: "wrap",
                  gap: 12
                }}
              >
                <div style={{ fontSize: 12, color: "#166534", display: "flex", alignItems: "center", gap: 6 }}>
                  <Check size={16} />
                  <span>Unsaved inline changes for <strong>{editDraft.title || selectedMatter.title}</strong></span>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={cancelEditing360}
                    disabled={isSaving360}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={saveEditing360}
                    disabled={isSaving360}
                    style={{ background: "var(--app-teal)", borderColor: "var(--app-teal)" }}
                  >
                    <Check size={14} /> {isSaving360 ? "Saving..." : "Save 360 Changes"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">MATTERS · {matters.length} REGISTERED ({activeCount} ACTIVE)</span>
          <h1>Legal Matters & Case Docket</h1>
          <p>Track assignments, case types, lifecycle stages, connected court proceedings, property registry, tasks, and documents.</p>
        </div>
        <div className="heading-actions">
          {matterTab === "proceedings" ? (
            <button className="primary-button" onClick={() => onAddProceeding && onAddProceeding(selectedMatter?.id)}>
              <Plus size={16} /> Add proceeding
            </button>
          ) : matterTab === "properties" ? (
            <button className="primary-button" onClick={() => handleOpenAddParcel(selectedMatter?.id)}>
              <Plus size={16} /> Add parcel
            </button>
          ) : (
            <button className="primary-button" onClick={onAddMatter}>
              <Plus size={16} /> New matter
            </button>
          )}
        </div>
      </div>

      {/* Sub-Navigation Tabs & Responsive View Switcher */}
      <div className="list-toolbar" style={{ marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div className="view-toggle matter-subnav-toggle">
          <button className={matterTab === "register" ? "active" : ""} onClick={() => setMatterTab("register")}>
            <BriefcaseBusiness size={14} style={{ display: "inline", marginRight: 5 }} /> Matter Register & 360 Workspace ({matters.length})
          </button>
          <button className={matterTab === "proceedings" ? "active" : ""} onClick={() => setMatterTab("proceedings")}>
            <Gavel size={14} style={{ display: "inline", marginRight: 5 }} /> Connected Proceedings ({proceedings.length})
          </button>
          <button className={matterTab === "properties" ? "active" : ""} onClick={() => setMatterTab("properties")}>
            <Landmark size={14} style={{ display: "inline", marginRight: 5 }} /> Property & Land Registry ({allProperties.length})
          </button>
        </div>

        {matterTab === "register" && (
          <div style={{ fontSize: 12, color: "var(--app-muted)" }}>
            Showing <strong>{totalItems === 0 ? 0 : startIndex + 1}–{endIndex}</strong> of <strong>{totalItems}</strong> matters
          </div>
        )}
      </div>

      {/* Comprehensive Filter & Search Toolbar (When in Register tab) */}
      {matterTab === "register" && (
        <div className="matters-filter-toolbar">
          <div className="matters-search-box">
            <Search size={15} style={{ color: "var(--app-muted)" }} />
            <input
              placeholder="Search title, case no, forum, client, mobile no, client ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="matters-search-clear"
                onClick={() => setSearch("")}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <div className="matters-filter-controls">
            <select
              className="matters-filter-select"
              value={practiceFilter}
              onChange={(e) => setPracticeFilter(e.target.value)}
              title="Filter by Practice Area"
            >
              <option value="all">All Practice Areas</option>
              <option value="Civil litigation">Civil litigation</option>
              <option value="Criminal / Bail">Criminal / Bail</option>
              <option value="Revenue / Land">Revenue / Land</option>
              <option value="Property documentation">Property documentation</option>
              <option value="Family / Succession">Family / Succession</option>
              <option value="Corporate / Commercial">Corporate / Commercial</option>
            </select>

            <select
              className="matters-filter-select"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              title="Filter by Priority"
            >
              <option value="all">All Priorities</option>
              <option value="critical">Critical priority</option>
              <option value="high">High priority</option>
              <option value="normal">Normal priority</option>
              <option value="low">Low priority</option>
            </select>

            <select
              className="matters-filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              title="Filter by Status"
            >
              <option value="all">All Statuses</option>
              {MATTER_STATUS_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              className="matters-filter-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              title="Sort matters"
            >
              <option value="nextDate">Sort: Next Hearing (Soonest)</option>
              <option value="recent">Sort: Recently Updated</option>
              <option value="priority">Sort: Priority (Critical first)</option>
              <option value="title">Sort: Title (A → Z)</option>
            </select>
          </div>
        </div>
      )}

      {/* Active Filter Feedback Chips & 1-Click Reset Bar */}
      {matterTab === "register" && (search.trim() !== "" || practiceFilter !== "all" || priorityFilter !== "all" || statusFilter !== "all") && (
        <div className="task-active-filters-bar" style={{ borderRadius: 8, border: "1px solid #e2e8f0", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", flex: 1, minWidth: 0 }}>
            <span className="task-filter-indicator-tag">
              <Filter size={12} /> Active:
            </span>

            {search.trim() !== "" && (
              <span className="task-active-chip">
                <span>Search: <strong>"{search}"</strong></span>
                <button type="button" onClick={() => setSearch("")} title="Clear search">✕</button>
              </span>
            )}

            {practiceFilter !== "all" && (
              <span className="task-active-chip">
                <span>Practice: <strong>{practiceFilter}</strong></span>
                <button type="button" onClick={() => setPracticeFilter("all")} title="Remove practice area filter">✕</button>
              </span>
            )}

            {priorityFilter !== "all" && (
              <span className="task-active-chip">
                <span>Priority: <strong style={{ textTransform: "capitalize" }}>{priorityFilter}</strong></span>
                <button type="button" onClick={() => setPriorityFilter("all")} title="Remove priority filter">✕</button>
              </span>
            )}

            {statusFilter !== "all" && (
              <span className="task-active-chip">
                <span>Status: <strong>{getMatterStatusMeta(statusFilter).label}</strong></span>
                <button type="button" onClick={() => setStatusFilter("all")} title="Remove status filter">✕</button>
              </span>
            )}

            <button
              type="button"
              className="task-reset-filters-link"
              onClick={() => {
                setSearch("");
                setPracticeFilter("all");
                setPriorityFilter("all");
                setStatusFilter("all");
              }}
            >
              Reset to all matters
            </button>
          </div>
          <div style={{ fontSize: 11, color: "var(--app-muted)" }}>
            Found {totalItems} {totalItems === 1 ? "matter" : "matters"}
          </div>
        </div>
      )}

      {/* TAB 1: MATTER REGISTER & 360 WORKSPACE */}
      {matterTab === "register" && (
        <>
          <div>
            <div>
              {filteredAndSorted.length === 0 ? (
                <div className="panel" style={{ padding: 48, textAlign: "center", margin: "20px 0" }}>
                  <BriefcaseBusiness size={44} style={{ color: "var(--app-muted)", margin: "0 auto 14px", display: "block" }} />
                  <h3 style={{ margin: "0 0 8px", fontSize: 17, color: "var(--app-ink)" }}>No legal matters found</h3>
                  <p style={{ margin: "0 auto 20px", color: "var(--app-slate)", fontSize: 13, maxWidth: 440 }}>
                    {search || practiceFilter !== "all" || priorityFilter !== "all" || statusFilter !== "all" || forumFilter !== "all"
                      ? `No matters match your filter criteria. Try clearing filters or searching by a different name, phone, or client ID.`
                      : "Start managing your chamber's civil suits, bail applications, land revenue disputes, and legal assignments."}
                  </p>
                  <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
                    {(search || practiceFilter !== "all" || priorityFilter !== "all" || statusFilter !== "all" || forumFilter !== "all") && (
                      <button className="secondary-button" onClick={() => {
                        setSearch("");
                        setPracticeFilter("all");
                        setPriorityFilter("all");
                        setStatusFilter("all");
                        setForumFilter("all");
                      }}>
                        Clear all filters
                      </button>
                    )}
                    <button className="primary-button" onClick={onAddMatter}>
                      <Plus size={16} /> Start a new matter
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="matters-grid-container">
                    {pagedMatters.map((m) => {
                      const client = clientMap.get(m.client_id);
                      const mProceedings = proceedings.filter((p) => p.matter_id === m.id);
                      const mTasks = tasks.filter((t) => t.matterId === m.id);
                      const mDocs = documents.filter((d) => d.matter_id === m.id);
                      const mProps = allProperties.filter((p) => p.matter_id === m.id || p.matter_name === m.title);

                      const cfg = PRACTICE_AREA_CONFIG[m.practice_area as PracticeAreaKey] || PRACTICE_AREA_CONFIG["Civil litigation"];
                      const stagesList = cfg.stages;
                      const stageIdx = Math.max(0, stagesList.indexOf(m.current_stage || stagesList[0]));
                      const progressPct = Math.round(((stageIdx + 1) / stagesList.length) * 100);

                      const isUrgent = m.priority?.toLowerCase() === "critical" || m.priority?.toLowerCase() === "high";

                      return (
                        <div
                          key={m.id}
                          className="matter-card-full"
                          onClick={() => {
                            if (onOpenMatterDetail) {
                              onOpenMatterDetail(m.id, m.title);
                            } else {
                              setSelectedId(m.id);
                              setViewMode("detail");
                            }
                          }}
                        >
                          {/* Card Header Top Badges */}
                          <div className="matter-card-full-head">
                            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                              {(() => {
                                const sMeta = getMatterStatusMeta(m.status);
                                return (
                                  <span className={`status-chip ${sMeta.tone}`} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                                    <span>{sMeta.icon}</span> {sMeta.label}
                                  </span>
                                );
                              })()}
                              <span className="status-chip" style={{ background: "var(--app-canvas)", color: "var(--app-ink)", fontWeight: 600 }}>
                                {m.case_type || m.practice_area}
                              </span>
                              <span className={`status-chip ${isUrgent ? "coral" : "slate"}`} style={{ textTransform: "capitalize" }}>
                                {m.priority} priority
                              </span>
                            </div>
                            <span style={{ fontSize: 10, fontFamily: "monospace", color: "var(--app-muted)" }}>
                              ID: {m.id.slice(0, 8)}
                            </span>
                          </div>

                          {/* Card Title & Court Forum */}
                          <h3 className="matter-card-title">{m.title}</h3>
                          <div style={{ fontSize: 12, color: "var(--app-slate)", marginBottom: 8, display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                            <Building2 size={13} style={{ flexShrink: 0, color: "var(--app-teal)" }} />
                            <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={`${m.case_number || "Filing in progress"} · ${m.court_forum || "District Court Pune"}`}>
                              {m.case_number || "Filing in progress"} · {m.court_forum || "District Court Pune"}
                            </span>
                          </div>
                          {m.opponent_name && (
                            <div style={{ fontSize: 11, color: "var(--app-muted)", marginBottom: 12, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={m.opponent_name}>
                              Opponent: <strong>{m.opponent_name}</strong>
                            </div>
                          )}

                          {/* Connected Client Info Box */}
                          <div className="matter-client-box" style={{ minWidth: 0, flexWrap: "wrap", gap: 8 }}>
                            <div className="client-avatar compact teal" style={{ width: 26, height: 26, fontSize: 10, flexShrink: 0 }}>
                              {client?.name ? client.name.slice(0, 2).toUpperCase() : "CL"}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontWeight: 600, color: "var(--app-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={client?.name}>
                                {client?.name || "Client unassigned"}
                              </div>
                              {client?.city && <div style={{ fontSize: 10, color: "var(--app-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{client.city}</div>}
                            </div>
                            {client?.phone && (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 4,
                                  fontSize: 10,
                                  background: "white",
                                  padding: "3px 8px",
                                  borderRadius: 6,
                                  border: "1px solid var(--app-border)",
                                  color: "var(--app-teal)",
                                  fontWeight: 600,
                                  whiteSpace: "nowrap",
                                  flexShrink: 0
                                }}
                                title="Client Contact Number"
                              >
                                <Phone size={10} /> {client.phone}
                              </span>
                            )}
                            {client?.id && (
                              <span style={{ fontSize: 9, color: "var(--app-muted)", fontFamily: "monospace", flexShrink: 0 }} title="Client System ID">
                                CID: {client.id.slice(0, 8)}
                              </span>
                            )}
                          </div>

                          {/* Lifecycle Stage Progress Bar */}
                          <div className="matter-stage-bar">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, flexWrap: "wrap", gap: 4 }}>
                              <span style={{ color: "var(--app-ink)", fontWeight: 600, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                Stage: {m.current_stage || stagesList[0]}
                              </span>
                              <span style={{ color: "var(--app-muted)", fontSize: 10, flexShrink: 0 }}>
                                Step {stageIdx + 1} of {stagesList.length} ({progressPct}%)
                              </span>
                            </div>
                            <div className="matter-stage-bar-track">
                              <div className="matter-stage-bar-fill" style={{ width: `${progressPct}%` }} />
                            </div>
                          </div>

                          {/* Next Planned Action Banner */}
                          <div className="matter-action-banner">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, flexWrap: "wrap" }}>
                              <div style={{ display: "flex", alignItems: "flex-start", gap: 6, flex: "1 1 180px", minWidth: 0 }}>
                                <Clock3 size={13} style={{ flexShrink: 0, marginTop: 2, color: "var(--app-teal)" }} />
                                <div style={{ minWidth: 0 }}>
                                  <span style={{ fontWeight: 700, color: "var(--app-ink)" }}>Next Action: </span>
                                  <span style={{ wordBreak: "normal", overflowWrap: "break-word" }}>{m.next_action || "Schedule initial conference & vakalatnama"}</span>
                                </div>
                              </div>
                              {m.next_date && (
                                <span style={{
                                  background: "white",
                                  padding: "2px 8px",
                                  borderRadius: 4,
                                  fontSize: 10,
                                  fontWeight: 700,
                                  color: "var(--app-teal)",
                                  border: "1px solid rgba(19, 127, 125, 0.2)",
                                  whiteSpace: "nowrap",
                                  flexShrink: 0
                                }}>
                                  📅 {new Date(m.next_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Case Health / Connected Record Counts */}
                          <div className="matter-metrics-row">
                            <span title="Court Proceedings">
                              <Gavel size={12} style={{ display: "inline", marginRight: 3, verticalAlign: "-2px" }} />
                              {mProceedings.length} proceedings
                            </span>
                            <span title="Tasks & Deadlines">
                              <ListChecks size={12} style={{ display: "inline", marginRight: 3, verticalAlign: "-2px" }} />
                              {mTasks.length} tasks
                            </span>
                            <span title="Documents & Briefs">
                              <FileText size={12} style={{ display: "inline", marginRight: 3, verticalAlign: "-2px" }} />
                              {mDocs.length} docs
                            </span>
                            {mProps.length > 0 && (
                              <span title="Property / Land Parcels">
                                <Landmark size={12} style={{ display: "inline", marginRight: 3, verticalAlign: "-2px" }} />
                                {mProps.length} parcels
                              </span>
                            )}
                          </div>

                          {/* Action Buttons */}
                          <div className="matter-card-actions" onClick={(e) => e.stopPropagation()}>
                            <button
                              className="primary-button small"
                              onClick={() => {
                                if (onOpenMatterDetail) {
                                  onOpenMatterDetail(m.id, m.title);
                                } else {
                                  setSelectedId(m.id);
                                  setViewMode("detail");
                                }
                              }}
                            >
                              Open 360 Workspace <ArrowRight size={13} />
                            </button>
                            <div style={{ display: "flex", gap: 6 }}>
                              <button
                                className="secondary-button small"
                                onClick={() => onEditMatter(m)}
                                title="Edit matter details"
                              >
                                <SlidersHorizontal size={13} /> Edit
                              </button>
                              <button
                                className="secondary-button small"
                                onClick={() => onRecordHearing && onRecordHearing(m.id)}
                                title="Record hearing outcome"
                              >
                                <Gavel size={13} /> Hearing
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <PaginationBar
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={totalItems}
                    pageSize={pageSize}
                    onPageChange={setPage}
                    onPageSizeChange={setPageSize}
                    itemName="matters"
                  />
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* TAB 2: CONNECTED PROCEEDINGS (INTEGRATED UNDER MATTERS) */}
      {matterTab === "proceedings" && (
        <div style={{ display: "grid", gap: 16 }}>
          {proceedings.length === 0 ? (
            <div className="panel" style={{ padding: 40, textAlign: "center", gridColumn: "1 / -1" }}>
              <Gavel size={32} style={{ color: "var(--app-muted)", margin: "0 auto 12px", display: "block" }} />
              <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>No court proceedings registered</h3>
              <p style={{ margin: "0 0 16px", color: "var(--app-muted)", fontSize: 12 }}>
                Connect a bail application, civil suit, or revenue objection to any matter.
              </p>
              <button className="primary-button" onClick={() => onAddProceeding && onAddProceeding(selectedMatter?.id)}>
                <Plus size={16} /> Add proceeding
              </button>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
              {proceedings.map((p) => {
                const parentMatter = matters.find((m) => m.id === p.matter_id);
                return (
                  <div key={p.id} className="panel" style={{ padding: 18, display: "grid", gap: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                      <span className="status-chip coral">{p.status}</span>
                      <span style={{ fontSize: 10, color: "var(--app-muted)" }}>{p.reference}</span>
                    </div>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
                      {proceedings.map((p) => {
                        const parentMatter = matters.find((m) => m.id === p.matter_id);
                        return (
                          <div key={p.id} className="panel" style={{ padding: 18, display: "grid", gap: 10 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                              <span className="status-chip coral">{p.status}</span>
                              <span style={{ fontSize: 10, color: "var(--app-muted)" }}>{p.reference}</span>
                            </div>
                            <div>
                              <h3 style={{ margin: "4px 0", fontSize: 14 }}>{p.title}</h3>
                              <p style={{ margin: 0, fontSize: 11, color: "var(--app-slate)" }}>{p.forum}</p>
                              {parentMatter && (
                                <small style={{ color: "var(--app-teal)", fontWeight: 600, display: "block", marginTop: 4 }}>
                                  Linked to: {parentMatter.title}
                                </small>
                              )}
                            </div>
                            <div style={{ fontSize: 10, color: "var(--app-muted)", display: "flex", gap: 12 }}>
                              <span><Building2 size={13} style={{ display: "inline" }} /> {p.location || "Court Room"}</span>
                              <span><CalendarDays size={13} style={{ display: "inline" }} /> {p.next_date ? new Date(p.next_date).toLocaleDateString() : "Next date set"}</span>
                            </div>
                            <button className="primary-button small" style={{ marginTop: 6 }} onClick={() => onRecordHearing && onRecordHearing(p.matter_id, p.id)}>
                              Record outcome <ArrowUpRight size={14} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <div style={{ fontSize: 10, color: "var(--app-muted)", display: "flex", gap: 12 }}>
                      <span><Building2 size={13} style={{ display: "inline" }} /> {p.location || "Court Room"}</span>
                      <span><CalendarDays size={13} style={{ display: "inline" }} /> {p.next_date ? new Date(p.next_date).toLocaleDateString() : "Next date set"}</span>
                    </div>
                    <button className="primary-button small" style={{ marginTop: 6 }} onClick={() => onRecordHearing && onRecordHearing(p.matter_id)}>
                      Record outcome <ArrowUpRight size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PROPERTY & LAND REGISTRY (INTEGRATED UNDER MATTERS) */}
      {matterTab === "properties" && (
        <div style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
            {allProperties.map((prop) => (
              <div key={prop.id} className="panel" style={{ padding: 18, display: "grid", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                  <span className={`status-chip ${prop.status === "verified" || prop.status === "Search cleared" ? "teal" : prop.status === "Evidence collected" ? "indigo" : "gold"}`}>
                    {prop.status}
                  </span>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 10, color: "var(--app-muted)" }}>{prop.ref}</span>
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => handleOpenEditParcel(prop)}
                      title="Edit parcel details"
                      style={{ width: 22, height: 22, padding: 0 }}
                    >
                      <Pencil size={11} />
                    </button>
                  </div>
                </div>
                <div>
                  <h3 style={{ margin: "4px 0", fontSize: 14 }}>{prop.title}</h3>
                  <p style={{ margin: 0, fontSize: 11, color: "var(--app-slate)" }}><MapPin size={12} style={{ display: "inline" }} /> {prop.loc}</p>
                  <small style={{ color: "var(--app-teal)", fontWeight: 600, display: "block", marginTop: 4 }}>
                    Linked to: {prop.matter_name}
                  </small>
                </div>
                <div style={{ borderTop: "1px solid #edf0f2", paddingTop: 8 }}>
                  <span style={{ fontSize: 9, color: "var(--app-muted)", fontWeight: 700, display: "block", marginBottom: 4 }}>CHAIN OF TITLE DOCUMENTS</span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {(prop.docs || []).map((doc: string, idx: number) => (
                      <span key={idx} style={{ fontSize: 9, background: "var(--app-canvas)", padding: "2px 6px", borderRadius: 4, color: "var(--app-ink)" }}>
                        <ScrollText size={10} style={{ display: "inline", marginRight: 3 }} /> {doc}
                      </span>
                    ))}
                  </div>
                </div>
                <button className="secondary-button small" style={{ marginTop: 4 }} onClick={() => handleOpenTitleChain(prop)}>
                  View title chain <ArrowUpRight size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Property Parcel Modal */}
      {isParcelModalOpen && (
        <PropertyParcelModal
          initial={editingParcel}
          matters={matters}
          proceedings={proceedings}
          defaultMatterId={parcelDefaultMatterId || selectedMatter?.id}
          onClose={() => {
            setIsParcelModalOpen(false);
            setEditingParcel(null);
            setParcelDefaultMatterId(undefined);
          }}
          onSave={handleSaveParcelRecord}
          onDelete={handleDeleteParcelRecord}
        />
      )}

      {/* Title Chain Modal */}
      {titleChainModalOpen && selectedParcelForChain && (
        <TitleChainModal
          parcel={selectedParcelForChain}
          matter={matters.find((m) => m.id === selectedParcelForChain.matter_id)}
          documents={documents}
          onClose={() => {
            setTitleChainModalOpen(false);
            setSelectedParcelForChain(null);
          }}
          onEditParcel={(p) => {
            setTitleChainModalOpen(false);
            handleOpenEditParcel(p);
          }}
          onPreviewDoc={onPreviewDoc}
          onUploadDoc={onUploadDoc}
          onNotify={onNotify}
        />
      )}
    </>
  );
}
