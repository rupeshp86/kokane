import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, Archive, ArrowLeft, BriefcaseBusiness, Check, ChevronLeft, ChevronRight, CircleDollarSign, Edit2, Edit3, Eye, FileText, Filter, Mail, MapPin, MessageCircle, Phone, Plus, Search, Send, ShieldCheck, SlidersHorizontal, Type, Users, X } from "lucide-react";
import type { ApiClient, ApiMatter } from "../../lib/api";
import type { NavKey } from "../../types";
import { PaginationBar } from "../common";
import { validateClientFields, type ClientValidationErrors } from "../../utils/validators";
import { getMatterStatusMeta } from "../../constants/practiceAreas";

export function ClientsView({
  clients,
  matters,
  focusClient,
  onOpenClientDetail,
  onBack,
  previousLabel,
  onAddClient,
  onEditClient,
  onSaveClient,
  onAddMatterForClient,
  onAddInvoiceForClient,
  onNavigateToMatter,
  onNavigate,
  onNotify
}: {
  clients: ApiClient[];
  matters: ApiMatter[];
  focusClient?: string;
  onOpenClientDetail?: (id: string, name: string) => void;
  onBack?: () => void;
  previousLabel?: string;
  onAddClient: () => void;
  onEditClient: (c: ApiClient) => void;
  onSaveClient?: (initial: ApiClient, draft: Partial<ApiClient>) => Promise<void> | void;
  onAddMatterForClient?: (cid: string) => void;
  onAddInvoiceForClient?: (cid: string) => void;
  onNavigateToMatter?: (mid: string) => void;
  onNavigate: (key: NavKey) => void;
  onNotify: (msg: string) => void;
}) {
  const [viewMode, setViewMode] = useState<"cards" | "detail">(focusClient ? "detail" : "cards");
  const [selectedId, setSelectedId] = useState<string>(focusClient || clients[0]?.id || "");
  const [isEditing360, setIsEditing360] = useState(false);
  const [editDraft, setEditDraft] = useState<Partial<ApiClient>>({});
  const [editDraftErrors, setEditDraftErrors] = useState<ClientValidationErrors>({});
  const [isSaving360, setIsSaving360] = useState(false);

  const updateDraftField = (field: keyof ApiClient, value: any) => {
    setEditDraft((prev) => {
      const next = { ...prev, [field]: value };
      const errs = validateClientFields({
        name: next.name,
        phone: next.phone,
        email: next.email,
        pan_number: next.pan_number,
        aadhaar_number: next.aadhaar_number,
        pincode: next.pincode,
        gstin: next.gstin
      });
      setEditDraftErrors(errs);
      return next;
    });
  };
  const [search, setSearch] = useState("");
  const [clientTypeFilter, setClientTypeFilter] = useState("all");
  const [kycFilter, setKycFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"nameAsc" | "nameDesc" | "matters" | "recent" | "city">("nameAsc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  useEffect(() => {
    if (focusClient) {
      setSelectedId(focusClient);
      setViewMode("detail");
    } else {
      setViewMode("cards");
    }
  }, [focusClient]);

  // Available unique cities for territorial filter
  const availableCities = useMemo(() => {
    const set = new Set<string>();
    clients.forEach((c) => {
      if (c.city && c.city.trim()) set.add(c.city.trim());
    });
    return Array.from(set).sort();
  }, [clients]);

  useEffect(() => {
    setPage(1);
  }, [search, clientTypeFilter, kycFilter, statusFilter, cityFilter, sortBy]);

  const filteredAndSortedClients = useMemo(() => {
    const q = search.toLowerCase().trim();
    const qDigits = q.replace(/\D/g, "");

    const matched = clients.filter((c) => {
      if (q) {
        const nameMatch = c.name.toLowerCase().includes(q);
        const idMatch = c.id.toLowerCase().includes(q);
        const phoneMatch = c.phone
          ? c.phone.toLowerCase().includes(q) || (qDigits.length >= 3 && c.phone.replace(/\D/g, "").includes(qDigits))
          : false;
        const emailMatch = c.email ? c.email.toLowerCase().includes(q) : false;
        const cityMatch = c.city ? c.city.toLowerCase().includes(q) : false;
        const stateMatch = c.state ? c.state.toLowerCase().includes(q) : false;
        const addressMatch = c.address ? c.address.toLowerCase().includes(q) : false;
        const panMatch = c.pan_number ? c.pan_number.toLowerCase().includes(q) : false;
        const aadhaarMatch = c.aadhaar_number ? c.aadhaar_number.toLowerCase().includes(q) : false;
        const gstinMatch = c.gstin ? c.gstin.toLowerCase().includes(q) : false;
        const typeMatch = c.client_type ? c.client_type.toLowerCase().includes(q) : false;
        const repMatch = c.emergency_contact ? c.emergency_contact.toLowerCase().includes(q) : false;
        const notesMatch = c.notes ? c.notes.toLowerCase().includes(q) : false;
        const rackMatch = c.physical_file_location ? c.physical_file_location.toLowerCase().includes(q) : false;

        const clientMatters = matters.filter((m) => m.client_id === c.id);
        const matterMatch = clientMatters.some((m) => m.title.toLowerCase().includes(q) || (m.case_number && m.case_number.toLowerCase().includes(q)));

        if (
          !nameMatch &&
          !idMatch &&
          !phoneMatch &&
          !emailMatch &&
          !cityMatch &&
          !stateMatch &&
          !addressMatch &&
          !panMatch &&
          !aadhaarMatch &&
          !gstinMatch &&
          !typeMatch &&
          !repMatch &&
          !notesMatch &&
          !rackMatch &&
          !matterMatch
        ) {
          return false;
        }
      }

      if (clientTypeFilter !== "all" && c.client_type?.toLowerCase() !== clientTypeFilter.toLowerCase()) {
        return false;
      }

      if (kycFilter !== "all") {
        if (kycFilter === "verified" && !c.pan_number) return false;
        if (kycFilter === "pending" && c.pan_number) return false;
      }

      if (statusFilter !== "all" && c.status?.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }

      if (cityFilter !== "all" && (!c.city || c.city.toLowerCase() !== cityFilter.toLowerCase())) {
        return false;
      }

      return true;
    });

    return matched.sort((a, b) => {
      if (sortBy === "nameAsc") {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === "nameDesc") {
        return b.name.localeCompare(a.name);
      }
      if (sortBy === "matters") {
        const countA = matters.filter((m) => m.client_id === a.id).length;
        const countB = matters.filter((m) => m.client_id === b.id).length;
        return countB - countA;
      }
      if (sortBy === "city") {
        return (a.city || "").localeCompare(b.city || "");
      }
      if (sortBy === "recent") {
        const timeA = new Date(a.updated_at || a.created_at || 0).getTime();
        const timeB = new Date(b.updated_at || b.created_at || 0).getTime();
        return timeB - timeA;
      }
      return 0;
    });
  }, [clients, matters, search, clientTypeFilter, kycFilter, statusFilter, cityFilter, sortBy]);

  const totalClients = filteredAndSortedClients.length;
  const totalPages = Math.max(1, Math.ceil(totalClients / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalClients);
  const pagedClients = filteredAndSortedClients.slice(startIndex, endIndex);

  const selectedClient =
    clients.find((c) => c.id === selectedId || (c.name && c.name.toLowerCase() === selectedId.toLowerCase())) ||
    (focusClient ? clients.find((c) => c.id === focusClient || (c.name && c.name.toLowerCase() === focusClient.toLowerCase())) : undefined) ||
    filteredAndSortedClients[0] ||
    clients[0];
  const linkedMatters = selectedClient ? matters.filter((m) => m.client_id === selectedClient.id) : [];

  const currentClientIndex = useMemo(() => {
    return filteredAndSortedClients.findIndex((c) => c.id === selectedClient?.id);
  }, [filteredAndSortedClients, selectedClient]);

  useEffect(() => {
    setIsEditing360(false);
    setEditDraft({});
  }, [selectedId, focusClient]);

  const startEditing360 = () => {
    if (!selectedClient) return;
    const initialDraft = {
      name: selectedClient.name,
      client_type: selectedClient.client_type || "individual",
      phone: selectedClient.phone || "",
      email: selectedClient.email || "",
      preferred_language: selectedClient.preferred_language || "English",
      status: selectedClient.status || "active",
      pan_number: selectedClient.pan_number || "",
      aadhaar_number: selectedClient.aadhaar_number || "",
      gstin: selectedClient.gstin || "",
      address: selectedClient.address || "",
      city: selectedClient.city || "",
      state: selectedClient.state || "Maharashtra",
      pincode: selectedClient.pincode || "",
      emergency_contact: selectedClient.emergency_contact || "",
      physical_file_location: selectedClient.physical_file_location || "",
      notes: selectedClient.notes || ""
    };
    setEditDraft(initialDraft);
    const errs = validateClientFields(initialDraft);
    setEditDraftErrors(errs);
    setIsEditing360(true);
  };

  const cancelEditing360 = () => {
    setIsEditing360(false);
    setEditDraft({});
    setEditDraftErrors({});
  };

  const saveEditing360 = async () => {
    if (!selectedClient) return;
    const trimmedName = editDraft.name?.trim();
    if (!trimmedName) {
      setEditDraftErrors((prev) => ({ ...prev, name: "Client name is required" }));
      onNotify("Client name is required");
      return;
    }
    const errs = validateClientFields({
      name: trimmedName,
      phone: editDraft.phone,
      email: editDraft.email,
      pan_number: editDraft.pan_number,
      aadhaar_number: editDraft.aadhaar_number,
      pincode: editDraft.pincode,
      gstin: editDraft.gstin
    });
    setEditDraftErrors(errs);
    const errList = Object.values(errs);
    if (errList.length > 0) {
      onNotify(`Validation Error: ${errList[0]}`);
      return;
    }
    setIsSaving360(true);
    try {
      const payload: Partial<ApiClient> = {
        name: trimmedName,
        client_type: editDraft.client_type || "individual",
        phone: editDraft.phone?.trim() || null,
        email: editDraft.email?.trim() || null,
        preferred_language: editDraft.preferred_language || "English",
        status: (editDraft.status as any) || "active",
        pan_number: editDraft.pan_number?.trim().toUpperCase() || null,
        aadhaar_number: editDraft.aadhaar_number?.trim() || null,
        gstin: editDraft.gstin?.trim().toUpperCase() || null,
        address: editDraft.address?.trim() || null,
        city: editDraft.city?.trim() || null,
        state: editDraft.state?.trim() || "Maharashtra",
        pincode: editDraft.pincode?.trim() || null,
        emergency_contact: editDraft.emergency_contact?.trim() || null,
        physical_file_location: editDraft.physical_file_location?.trim() || null,
        notes: editDraft.notes?.trim() || null
      };

      if (onSaveClient) {
        await onSaveClient(selectedClient, payload);
      } else {
        onEditClient({ ...selectedClient, ...payload });
      }
      setIsEditing360(false);
      onNotify(`Saved updates for ${trimmedName}`);
    } catch (err: any) {
      onNotify(`Error saving client: ${err?.message || "Failed"}`);
    } finally {
      setIsSaving360(false);
    }
  };


  if (viewMode === "detail" && selectedClient) {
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
              <ArrowLeft size={16} style={{ color: "var(--app-teal)" }} /> <span>{previousLabel ? `Back to ${previousLabel}` : "Back to All Clients"}</span>
            </button>
            <div className="detail-nav-divider" style={{ height: 20, width: 1, background: "var(--app-border)" }} />
            <div className="detail-nav-title" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
              <span style={{ color: "var(--app-muted)", cursor: "pointer" }} onClick={() => (onBack ? onBack() : setViewMode("cards"))}>Clients</span>
              <span style={{ color: "var(--app-muted)" }}>/</span>
              <strong style={{ color: "var(--app-ink)", fontWeight: 700 }}>{selectedClient.name}</strong>
              <span className={`status-chip ${selectedClient.status === "active" ? "teal" : "slate"}`} style={{ fontSize: 10 }}>
                {selectedClient.status || "active"}
              </span>
              <span style={{ fontSize: 11, fontFamily: "monospace", color: "var(--app-muted)" }}>
                ID: {selectedClient.id.slice(0, 8)}
              </span>
            </div>
          </div>

          <div className="detail-nav-actions" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {onAddMatterForClient && (
              <button
                type="button"
                className="secondary-button small"
                onClick={() => onAddMatterForClient(selectedClient.id)}
                style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 32, fontSize: 12 }}
              >
                <Plus size={13} /> Add matter
              </button>
            )}
            {onAddInvoiceForClient && (
              <button
                type="button"
                className="secondary-button small"
                onClick={() => onAddInvoiceForClient(selectedClient.id)}
                style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 32, fontSize: 12 }}
              >
                <CircleDollarSign size={13} /> Record invoice
              </button>
            )}
          </div>
        </div>

        {/* Dedicated Full-Width Client 360 Workspace (No left roster) */}
        <section className="panel detail-panel" style={{ width: "100%", maxWidth: "100%", margin: 0 }}>
          <div className="detail-hero">
            <div className="client-avatar teal">{(isEditing360 ? editDraft.name || selectedClient.name : selectedClient.name).slice(0, 2).toUpperCase()}</div>
            <div className="detail-hero-copy">
              <div className="event-topline">
                {isEditing360 ? (
                  <>
                    <select
                      value={editDraft.status || "active"}
                      onChange={(e) => setEditDraft((prev) => ({ ...prev, status: e.target.value as any }))}
                      style={{ height: 26, fontSize: 11, borderRadius: 4, padding: "0 6px", border: "1px solid var(--app-border)", background: "white" }}
                    >
                      <option value="active">Active</option>
                      <option value="prospective">Prospective</option>
                      <option value="archived">Archived</option>
                    </select>
                    <select
                      value={editDraft.client_type || "individual"}
                      onChange={(e) => setEditDraft((prev) => ({ ...prev, client_type: e.target.value }))}
                      style={{ height: 26, fontSize: 11, borderRadius: 4, padding: "0 6px", border: "1px solid var(--app-border)", background: "white" }}
                    >
                      <option value="individual">Individual Client</option>
                      <option value="corporate">Corporate Client</option>
                      <option value="partnership">Partnership Client</option>
                      <option value="trust">Trust / Society Client</option>
                    </select>
                    <select
                      value={editDraft.preferred_language || "English"}
                      onChange={(e) => setEditDraft((prev) => ({ ...prev, preferred_language: e.target.value }))}
                      style={{ height: 26, fontSize: 11, borderRadius: 4, padding: "0 6px", border: "1px solid var(--app-border)", background: "white" }}
                    >
                      <option value="English">English</option>
                      <option value="Marathi">Marathi</option>
                      <option value="Hindi">Hindi</option>
                    </select>
                    <span>ID: {selectedClient.id.slice(0, 8)}</span>
                  </>
                ) : (
                  <>
                    <span className="status-chip teal">{selectedClient.status}</span>
                    <span className="status-chip" style={{ background: "var(--app-canvas)", color: "var(--app-slate)", textTransform: "capitalize" }}>
                      {selectedClient.client_type ? (selectedClient.client_type === "individual" ? "Individual Client" : `${selectedClient.client_type} Client`) : "Individual Client"}
                    </span>
                    <span>ID: {selectedClient.id.slice(0, 8)}</span>
                  </>
                )}
              </div>

              {isEditing360 ? (
                <div style={{ marginTop: 4, marginBottom: 4 }}>
                  <input
                    value={editDraft.name || ""}
                    onChange={(e) => updateDraftField("name", e.target.value)}
                    placeholder="Client Full Name *"
                    style={{
                      fontSize: 20,
                      fontWeight: 700,
                      color: "var(--app-ink)",
                      padding: "4px 10px",
                      borderRadius: 6,
                      border: editDraftErrors.name ? "1.5px solid #ef4444" : "1.5px solid var(--app-teal)",
                      background: editDraftErrors.name ? "#fff5f5" : "white",
                      width: "min(380px, 100%)"
                    }}
                  />
                  {editDraftErrors.name && (
                    <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                      <AlertCircle size={12} style={{ flexShrink: 0 }} /> {editDraftErrors.name}
                    </span>
                  )}
                </div>
              ) : (
                <h2>{selectedClient.name}</h2>
              )}

              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 4, fontSize: 13, color: "var(--app-slate)" }}>
                <span>{selectedClient.city ? `${selectedClient.city}, ` : ""}{selectedClient.state || "Maharashtra"}</span>
                <span>·</span>
                <span>Language: {selectedClient.preferred_language || "English"}</span>
                <span>·</span>
                <span>{linkedMatters.length} Tracked {linkedMatters.length === 1 ? "Matter" : "Matters"}</span>
              </div>
            </div>

            <div className="detail-hero-actions">
              <button
                className="primary-button small"
                onClick={() => onEditClient(selectedClient)}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, height: 32, fontSize: 12 }}
                title="Edit client profile"
              >
                <Edit2 size={13} /> Edit Client
              </button>
            </div>
          </div>

          {/* Inline Edit Alert Banner */}
          {isEditing360 && (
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
                gap: 12
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: Object.keys(editDraftErrors).length > 0 ? "#fee2e2" : "#d1fae5", display: "flex", alignItems: "center", justifyContent: "center", color: Object.keys(editDraftErrors).length > 0 ? "#dc2626" : "var(--app-teal)" }}>
                  {Object.keys(editDraftErrors).length > 0 ? <AlertCircle size={15} /> : <Edit3 size={15} />}
                </div>
                <div>
                  <strong style={{ fontSize: 13, color: Object.keys(editDraftErrors).length > 0 ? "#b91c1c" : "#065f46" }}>
                    {Object.keys(editDraftErrors).length > 0 ? `Validation Warnings (${Object.keys(editDraftErrors).length} invalid field${Object.keys(editDraftErrors).length > 1 ? "s" : ""})` : "Inline Edit Mode Active"}
                  </strong>
                  <div style={{ fontSize: 11, color: Object.keys(editDraftErrors).length > 0 ? "#991b1b" : "#047857" }}>
                    {Object.keys(editDraftErrors).length > 0
                      ? "Please correct highlighted fields with red outlines before saving."
                      : "Edit all fields directly across cards below (PAN, Aadhaar, GSTIN, Address, Contacts, Notes, Rack Location). Click 'Save 360' when done."}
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
          )}

          {/* Quick Metrics Bar */}
          <div className="detail-stat-row client-360-metric-bar" style={{ padding: "16px 20px 0", marginBottom: 0 }}>
            <div className="module-metric">
              <span>Entity & Type</span>
              {isEditing360 ? (
                <select
                  value={editDraft.client_type || "individual"}
                  onChange={(e) => setEditDraft((prev) => ({ ...prev, client_type: e.target.value }))}
                  style={{ height: 26, fontSize: 12, marginTop: 4, width: "100%", borderRadius: 4, border: "1px solid var(--app-border)" }}
                >
                  <option value="individual">Individual</option>
                  <option value="corporate">Corporate / Company</option>
                  <option value="partnership">Partnership / LLP</option>
                  <option value="trust">Trust / Society</option>
                </select>
              ) : (
                <>
                  <strong style={{ fontSize: 14, textTransform: "capitalize" }}>{selectedClient.client_type || "Individual"}</strong>
                  <small>{selectedClient.preferred_language} communication</small>
                </>
              )}
            </div>
            <div className="module-metric">
              <span>Territorial Jurisdiction</span>
              <strong style={{ fontSize: 14 }}>{(isEditing360 ? editDraft.city || selectedClient.city : selectedClient.city) || "Pune District"}</strong>
              <small>{(isEditing360 ? editDraft.pincode : selectedClient.pincode) ? `PIN: ${isEditing360 ? editDraft.pincode : selectedClient.pincode}` : ((isEditing360 ? editDraft.state : selectedClient.state) || "Maharashtra")}</small>
            </div>
            <div className="module-metric">
              <span>Statutory KYC</span>
              <strong style={{ fontSize: 14, color: (isEditing360 ? editDraft.pan_number : selectedClient.pan_number) ? "var(--app-teal)" : "var(--app-coral)" }}>
                {(isEditing360 ? editDraft.pan_number : selectedClient.pan_number) ? "VERIFIED" : "PENDING"}
              </strong>
              <small>{(isEditing360 ? editDraft.aadhaar_number : selectedClient.aadhaar_number) ? "Gov ID recorded" : "Aadhaar / ID pending"}</small>
            </div>
            <div className="module-metric">
              <span>Active Matters</span>
              <strong style={{ fontSize: 14 }}>{linkedMatters.length}</strong>
              <small>Tracked cases</small>
            </div>
          </div>

          {/* Client 360 Detail Cards Grid */}
          <div className="client-360-columns" style={{ padding: "16px 20px 24px", display: "grid", gap: 16 }}>
            {/* Left Column: Contact, Address, Chamber Notes */}
            <div style={{ display: "grid", gap: 16 }}>
              {/* Contact & Representation */}
              <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 16 }}>
                <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13 }}>
                    <Users size={16} color="var(--app-teal)" />
                    <span>Contact & Representation</span>
                  </div>
                  {!isEditing360 && (
                    <button
                      type="button"
                      className="ghost-button small"
                      onClick={startEditing360}
                      style={{ fontSize: 11, color: "var(--app-teal)", padding: "2px 7px", display: "inline-flex", alignItems: "center", gap: 3 }}
                      title="Edit contact info inline"
                    >
                      <Edit3 size={11} /> Edit
                    </button>
                  )}
                </div>
                <div style={{ display: "grid", gap: 10, fontSize: 12 }}>
                  {isEditing360 ? (
                    <>
                      <div>
                        <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Primary Phone</span>
                        <input
                          type="tel"
                          value={editDraft.phone || ""}
                          onChange={(e) => updateDraftField("phone", e.target.value)}
                          placeholder="+91 98220 00000"
                          style={{
                            height: 32,
                            padding: "0 8px",
                            borderRadius: 6,
                            border: editDraftErrors.phone ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                            background: editDraftErrors.phone ? "#fff5f5" : "white",
                            fontSize: 12,
                            width: "100%"
                          }}
                        />
                        {editDraftErrors.phone && (
                          <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                            <AlertCircle size={12} style={{ flexShrink: 0 }} /> {editDraftErrors.phone}
                          </span>
                        )}
                      </div>
                      <div>
                        <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Email Address</span>
                        <input
                          type="email"
                          value={editDraft.email || ""}
                          onChange={(e) => updateDraftField("email", e.target.value)}
                          placeholder="client@example.com"
                          style={{
                            height: 32,
                            padding: "0 8px",
                            borderRadius: 6,
                            border: editDraftErrors.email ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                            background: editDraftErrors.email ? "#fff5f5" : "white",
                            fontSize: 12,
                            width: "100%"
                          }}
                        />
                        {editDraftErrors.email && (
                          <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                            <AlertCircle size={12} style={{ flexShrink: 0 }} /> {editDraftErrors.email}
                          </span>
                        )}
                      </div>
                      <div>
                        <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Authorized Rep / Emergency Contact</span>
                        <input
                          value={editDraft.emergency_contact || ""}
                          onChange={(e) => updateDraftField("emergency_contact", e.target.value)}
                          placeholder="e.g. Smt. Sunita Deshmukh (Wife, +91 98220 12345)"
                          style={{ height: 32, padding: "0 8px", borderRadius: 6, border: "1px solid var(--app-border)", fontSize: 12, width: "100%" }}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f0f3f5", paddingBottom: 6 }}>
                        <span style={{ color: "var(--app-muted)" }}>Primary Phone</span>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <a href={`tel:${selectedClient.phone}`} style={{ color: "var(--app-ink)", fontWeight: 600, textDecoration: "none" }}>
                            {selectedClient.phone || "Not recorded"}
                          </a>
                          {selectedClient.phone && (
                            <a
                              href={`https://wa.me/${selectedClient.phone.replace(/\D/g, "").length === 10 ? `91${selectedClient.phone.replace(/\D/g, "")}` : selectedClient.phone.replace(/\D/g, "")}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: "#16a34a", display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11, background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "2px 7px", borderRadius: 4, textDecoration: "none", fontWeight: 600 }}
                              title="Chat on WhatsApp"
                            >
                              <MessageCircle size={12} /> WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f0f3f5", paddingBottom: 6 }}>
                        <span style={{ color: "var(--app-muted)" }}>Email Address</span>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          {selectedClient.email ? (
                            <a
                              href={`mailto:${selectedClient.email}`}
                              style={{ color: "var(--app-indigo)", fontWeight: 600, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}
                              title="Send Email"
                            >
                              <Mail size={12} /> {selectedClient.email}
                            </a>
                          ) : (
                            <strong style={{ color: "var(--app-ink)" }}>Not recorded</strong>
                          )}
                        </div>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", paddingBottom: 2 }}>
                        <span style={{ color: "var(--app-muted)" }}>Authorized Rep / Emergency</span>
                        <strong style={{ color: "var(--app-ink)", textAlign: "right", maxWidth: "60%" }}>{selectedClient.emergency_contact || "None designated"}</strong>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Territorial Address & Postal Record */}
              <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 16 }}>
                <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13 }}>
                    <MapPin size={16} color="var(--app-teal)" />
                    <span>Territorial Address & Legal Jurisdiction</span>
                  </div>
                  {!isEditing360 && (
                    <button
                      type="button"
                      className="ghost-button small"
                      onClick={startEditing360}
                      style={{ fontSize: 11, color: "var(--app-teal)", padding: "2px 7px", display: "inline-flex", alignItems: "center", gap: 3 }}
                      title="Edit address inline"
                    >
                      <Edit3 size={11} /> Edit
                    </button>
                  )}
                </div>
                <div style={{ display: "grid", gap: 8, fontSize: 12 }}>
                  {isEditing360 ? (
                    <>
                      <div>
                        <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Premises & Street Address</span>
                        <textarea
                          rows={2}
                          value={editDraft.address || ""}
                          onChange={(e) => setEditDraft((prev) => ({ ...prev, address: e.target.value }))}
                          placeholder="Premises & street address..."
                          style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid var(--app-border)", fontSize: 12, width: "100%", resize: "vertical" }}
                        />
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 8, marginTop: 4 }}>
                        <div>
                          <small style={{ color: "var(--app-muted)", display: "block", marginBottom: 2 }}>City / Taluka</small>
                          <input
                            value={editDraft.city || ""}
                            onChange={(e) => setEditDraft((prev) => ({ ...prev, city: e.target.value }))}
                            placeholder="e.g. Pune"
                            style={{ height: 30, padding: "0 6px", borderRadius: 6, border: "1px solid var(--app-border)", fontSize: 12, width: "100%" }}
                          />
                        </div>
                        <div>
                          <small style={{ color: "var(--app-muted)", display: "block", marginBottom: 2 }}>State</small>
                          <input
                            value={editDraft.state || "Maharashtra"}
                            onChange={(e) => setEditDraft((prev) => ({ ...prev, state: e.target.value }))}
                            placeholder="Maharashtra"
                            style={{ height: 30, padding: "0 6px", borderRadius: 6, border: "1px solid var(--app-border)", fontSize: 12, width: "100%" }}
                          />
                        </div>
                        <div>
                          <small style={{ color: "var(--app-muted)", display: "block", marginBottom: 2 }}>PIN Code</small>
                          <input
                            value={editDraft.pincode || ""}
                            onChange={(e) => updateDraftField("pincode", e.target.value)}
                            placeholder="411005"
                            maxLength={6}
                            style={{
                              height: 30,
                              padding: "0 6px",
                              borderRadius: 6,
                              border: editDraftErrors.pincode ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                              background: editDraftErrors.pincode ? "#fff5f5" : "white",
                              fontSize: 12,
                              width: "100%"
                            }}
                          />
                          {editDraftErrors.pincode && (
                            <span style={{ display: "flex", alignItems: "center", gap: 3, color: "#dc2626", fontSize: 10, fontWeight: 500, marginTop: 2 }}>
                              <AlertCircle size={10} style={{ flexShrink: 0 }} /> {editDraftErrors.pincode}
                            </span>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Premises & Street Address</span>
                        <div style={{ color: "var(--app-ink)", background: "var(--app-canvas)", padding: "8px 10px", borderRadius: 6, lineHeight: 1.5 }}>
                          {selectedClient.address || "No premises address recorded yet. Click 'Edit' or 'Edit profile' to add."}
                        </div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 4 }}>
                        <div style={{ background: "#f8fbfb", padding: "8px 10px", borderRadius: 6 }}>
                          <small style={{ color: "var(--app-muted)", display: "block" }}>City / Taluka</small>
                          <strong style={{ fontSize: 12 }}>{selectedClient.city || "—"}</strong>
                        </div>
                        <div style={{ background: "#f8fbfb", padding: "8px 10px", borderRadius: 6 }}>
                          <small style={{ color: "var(--app-muted)", display: "block" }}>State</small>
                          <strong style={{ fontSize: 12 }}>{selectedClient.state || "Maharashtra"}</strong>
                        </div>
                        <div style={{ background: "#f8fbfb", padding: "8px 10px", borderRadius: 6 }}>
                          <small style={{ color: "var(--app-muted)", display: "block" }}>PIN Code</small>
                          <strong style={{ fontSize: 12 }}>{selectedClient.pincode || "—"}</strong>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Chamber Intake & Dispute Background Notes */}
              <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 16 }}>
                <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13 }}>
                    <FileText size={16} color="var(--app-teal)" />
                    <span>Chamber Intake & Dispute Background</span>
                  </div>
                  {!isEditing360 && (
                    <button
                      type="button"
                      className="ghost-button small"
                      onClick={startEditing360}
                      style={{ fontSize: 11, color: "var(--app-teal)", padding: "2px 7px", display: "inline-flex", alignItems: "center", gap: 3 }}
                      title="Edit chamber notes inline"
                    >
                      <Edit3 size={11} /> Edit
                    </button>
                  )}
                </div>
                {isEditing360 ? (
                  <textarea
                    rows={3}
                    value={editDraft.notes || ""}
                    onChange={(e) => setEditDraft((prev) => ({ ...prev, notes: e.target.value }))}
                    placeholder="No intake notes or conflict check remarks recorded yet. Record referral background, disputes, or notes..."
                    style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid var(--app-border)", fontSize: 12, width: "100%", lineHeight: 1.5, resize: "vertical" }}
                  />
                ) : (
                  <p style={{ margin: 0, fontSize: 12, lineHeight: 1.6, color: selectedClient.notes ? "var(--app-slate)" : "var(--app-muted)", background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 6 }}>
                    {selectedClient.notes || "No intake notes or conflict check remarks recorded yet. Use 'Edit' or 'Edit profile' to record referral background."}
                  </p>
                )}
              </div>
            </div>

            {/* Right Column: Statutory KYC & Connected Matters */}
            <div style={{ display: "grid", gap: 16, alignContent: "start" }}>
              {/* Statutory Identification & KYC Compliance */}
              <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 16 }}>
                <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13 }}>
                    <ShieldCheck size={16} color="var(--app-teal)" />
                    <span>Statutory KYC & Tax Compliance</span>
                  </div>
                  {!isEditing360 && (
                    <button
                      type="button"
                      className="ghost-button small"
                      onClick={startEditing360}
                      style={{ fontSize: 11, color: "var(--app-teal)", padding: "2px 7px", display: "inline-flex", alignItems: "center", gap: 3 }}
                      title="Edit KYC inline"
                    >
                      <Edit3 size={11} /> Edit
                    </button>
                  )}
                </div>
                <div style={{ display: "grid", gap: 10, fontSize: 12 }}>
                  {isEditing360 ? (
                    <>
                      <div>
                        <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Income Tax PAN</span>
                        <input
                          value={editDraft.pan_number || ""}
                          onChange={(e) => updateDraftField("pan_number", e.target.value.toUpperCase())}
                          placeholder="e.g. ABCDE1234F"
                          maxLength={10}
                          style={{
                            height: 32,
                            padding: "0 8px",
                            borderRadius: 6,
                            border: editDraftErrors.pan_number ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                            background: editDraftErrors.pan_number ? "#fff5f5" : "white",
                            fontSize: 12,
                            fontFamily: "monospace",
                            width: "100%",
                            textTransform: "uppercase"
                          }}
                        />
                        {editDraftErrors.pan_number && (
                          <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                            <AlertCircle size={12} style={{ flexShrink: 0 }} /> {editDraftErrors.pan_number}
                          </span>
                        )}
                      </div>
                      <div>
                        <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Aadhaar / Gov ID</span>
                        <input
                          value={editDraft.aadhaar_number || ""}
                          onChange={(e) => updateDraftField("aadhaar_number", e.target.value)}
                          placeholder="e.g. 1234 5678 9012"
                          style={{
                            height: 32,
                            padding: "0 8px",
                            borderRadius: 6,
                            border: editDraftErrors.aadhaar_number ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                            background: editDraftErrors.aadhaar_number ? "#fff5f5" : "white",
                            fontSize: 12,
                            fontFamily: "monospace",
                            width: "100%"
                          }}
                        />
                        {editDraftErrors.aadhaar_number && (
                          <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                            <AlertCircle size={12} style={{ flexShrink: 0 }} /> {editDraftErrors.aadhaar_number}
                          </span>
                        )}
                      </div>
                      <div>
                        <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>GSTIN Identification</span>
                        <input
                          value={editDraft.gstin || ""}
                          onChange={(e) => updateDraftField("gstin", e.target.value.toUpperCase())}
                          placeholder="e.g. 27AAAAA0000A1Z5"
                          maxLength={15}
                          style={{
                            height: 32,
                            padding: "0 8px",
                            borderRadius: 6,
                            border: editDraftErrors.gstin ? "1.5px solid #ef4444" : "1px solid var(--app-border)",
                            background: editDraftErrors.gstin ? "#fff5f5" : "white",
                            fontSize: 12,
                            fontFamily: "monospace",
                            width: "100%",
                            textTransform: "uppercase"
                          }}
                        />
                        {editDraftErrors.gstin && (
                          <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#dc2626", fontSize: 11, fontWeight: 500, marginTop: 3 }}>
                            <AlertCircle size={12} style={{ flexShrink: 0 }} /> {editDraftErrors.gstin}
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f0f3f5", paddingBottom: 8 }}>
                        <span style={{ color: "var(--app-muted)" }}>Income Tax PAN</span>
                        {selectedClient.pan_number ? (
                          <span style={{ fontFamily: "monospace", fontWeight: 700, background: "var(--app-teal-soft)", color: "var(--app-teal)", padding: "3px 8px", borderRadius: 5, letterSpacing: "0.05em" }}>
                            {selectedClient.pan_number}
                          </span>
                        ) : (
                          <span style={{ color: "var(--app-coral)", fontSize: 11 }}>Not provided</span>
                        )}
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f0f3f5", paddingBottom: 8 }}>
                        <span style={{ color: "var(--app-muted)" }}>Aadhaar / Gov ID</span>
                        {selectedClient.aadhaar_number ? (
                          <span style={{ fontFamily: "monospace", fontWeight: 600, color: "var(--app-ink)" }}>
                            {selectedClient.aadhaar_number}
                          </span>
                        ) : (
                          <span style={{ color: "var(--app-muted)", fontSize: 11 }}>Not provided</span>
                        )}
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 4 }}>
                        <span style={{ color: "var(--app-muted)" }}>GSTIN Identification</span>
                        {selectedClient.gstin ? (
                          <span style={{ fontFamily: "monospace", fontWeight: 700, background: "#f8fbfb", padding: "3px 8px", borderRadius: 5 }}>
                            {selectedClient.gstin}
                          </span>
                        ) : (
                          <span style={{ color: "var(--app-muted)", fontSize: 11 }}>N/A (Individual/Non-GST)</span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Chamber Physical Archive & Rack Location */}
              <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 16 }}>
                <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13 }}>
                    <Archive size={16} color="var(--app-teal)" />
                    <span>Chamber Physical Archive & Rack Location</span>
                  </div>
                  {!isEditing360 && (
                    <button
                      type="button"
                      className="ghost-button small"
                      onClick={startEditing360}
                      style={{ fontSize: 11, color: "var(--app-teal)", padding: "2px 7px", display: "inline-flex", alignItems: "center", gap: 3 }}
                      title="Edit rack location inline"
                    >
                      <Edit3 size={11} /> Edit
                    </button>
                  )}
                </div>
                <div style={{ display: "grid", gap: 10, fontSize: 12 }}>
                  {isEditing360 ? (
                    <>
                      <div>
                        <span style={{ color: "var(--app-muted)", fontSize: 11, display: "block", marginBottom: 3 }}>Physical Rack & Shelf</span>
                        <input
                          value={editDraft.physical_file_location || ""}
                          onChange={(e) => setEditDraft((prev) => ({ ...prev, physical_file_location: e.target.value }))}
                          placeholder="e.g. Chamber Red Compactor · Rack A-04 · Shelf 2 · Bundle #108"
                          style={{ height: 32, padding: "0 8px", borderRadius: 6, border: "1px solid var(--app-border)", fontSize: 12, width: "100%" }}
                        />
                      </div>
                      <div style={{ color: "var(--app-slate)", background: "var(--app-canvas)", padding: "8px 10px", borderRadius: 6, fontSize: 11, lineHeight: 1.5 }}>
                        Physical case file rack reference in chamber storage.
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #f0f3f5", paddingBottom: 8 }}>
                        <span style={{ color: "var(--app-muted)" }}>Physical Rack & Shelf</span>
                        {selectedClient.physical_file_location ? (
                          <span style={{ fontWeight: 600, background: "#fef3c7", color: "#92400e", padding: "4px 9px", borderRadius: 6, fontSize: 12, display: "inline-flex", alignItems: "center", gap: 5 }}>
                            <Archive size={13} /> {selectedClient.physical_file_location}
                          </span>
                        ) : (
                          <span style={{ color: "var(--app-muted)", fontSize: 11, fontStyle: "italic" }}>
                            Not assigned (Click 'Edit' or 'Edit profile' to index rack)
                          </span>
                        )}
                      </div>
                      <div style={{ color: "var(--app-slate)", background: "var(--app-canvas)", padding: "8px 10px", borderRadius: 6, fontSize: 11, lineHeight: 1.5 }}>
                        Original physical case files, registered deeds, vakalatnamas, and court certified copies are organized by this rack reference in chamber storage.
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Connected Legal Matters */}
              <div style={{ background: "white", border: "1px solid var(--app-border)", borderRadius: 10, padding: 16 }}>
                <div className="section-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13 }}>
                    <BriefcaseBusiness size={16} color="var(--app-teal)" />
                    <span>Connected Matters ({linkedMatters.length})</span>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    {onAddMatterForClient && (
                      <button
                        type="button"
                        className="ghost-button small"
                        onClick={() => onAddMatterForClient(selectedClient.id)}
                        style={{ fontSize: 11, color: "var(--app-teal)", padding: "3px 8px", display: "inline-flex", alignItems: "center", gap: 4 }}
                      >
                        <Plus size={12} /> Add matter
                      </button>
                    )}
                    {onAddInvoiceForClient && (
                      <button
                        type="button"
                        className="ghost-button small"
                        onClick={() => onAddInvoiceForClient(selectedClient.id)}
                        style={{ fontSize: 11, color: "var(--app-slate)", padding: "3px 8px", display: "inline-flex", alignItems: "center", gap: 4 }}
                      >
                        <CircleDollarSign size={12} /> Bill
                      </button>
                    )}
                  </div>
                </div>
                <div style={{ display: "grid", gap: 8 }}>
                  {linkedMatters.length === 0 ? (
                    <div style={{ color: "var(--app-muted)", fontSize: 12, padding: "8px 0" }}>No legal matters currently connected to this client.</div>
                  ) : (
                    linkedMatters.map((m) => (
                      <div
                        key={m.id}
                        className="detail-list-card"
                        onClick={() => onNavigateToMatter ? onNavigateToMatter(m.id) : onNavigate("matters")}
                        style={{ cursor: "pointer", background: "var(--app-canvas)", padding: "10px 12px", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}
                      >
                        <div>
                          <strong style={{ fontSize: 12, display: "block" }}>{m.title}</strong>
                          <small style={{ color: "var(--app-muted)", fontSize: 11 }}>{m.court_forum || "District Court"} · {m.case_number || "Pending filing"}</small>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span className={`status-chip small ${m.priority === "critical" ? "coral" : m.priority === "high" ? "gold" : "slate"}`}>{m.priority}</span>
                          {(() => {
                            const sMeta = getMatterStatusMeta(m.status);
                            return (
                              <span className={`status-chip small ${sMeta.tone}`} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                                <span>{sMeta.icon}</span> {sMeta.label}
                              </span>
                            );
                          })()}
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
                  marginTop: 4
                }}
              >
                <div style={{ fontSize: 12, color: "#166534", display: "flex", alignItems: "center", gap: 6 }}>
                  <Check size={16} />
                  <span>Unsaved inline changes for <strong>{editDraft.name || selectedClient.name}</strong></span>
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
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "var(--app-teal)", borderColor: "var(--app-teal)" }}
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
          <span className="eyebrow">CLIENT RELATIONSHIPS · {clients.length} REGISTERED</span>
          <h1>Client Directory & KYC Vault</h1>
          <p>Clients, verified contact information, territorial jurisdiction, and connected legal matters.</p>
        </div>
        <button className="primary-button" onClick={onAddClient}><Plus size={16} /> Add client</button>
      </div>

      {/* Directory Register Status Bar */}
      <div className="list-toolbar" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--app-ink)", letterSpacing: "-0.01em" }}>
            Client Directory Register
          </span>
          <span className="badge" style={{ background: "var(--app-teal-soft)", color: "var(--app-teal)", fontSize: 11, fontWeight: 600 }}>
            {totalClients} {totalClients === 1 ? "client" : "clients"}
          </span>
        </div>

        <div style={{ fontSize: 12, color: "var(--app-muted)" }}>
          Showing <strong>{totalClients === 0 ? 0 : startIndex + 1}–{endIndex}</strong> of <strong>{totalClients}</strong> registered clients
        </div>
      </div>

      {/* Comprehensive Filter & Search Toolbar (Matches Matters View) */}
      <div className="matters-filter-toolbar" style={{ marginBottom: 18 }}>
        <div className="matters-search-box">
          <Search size={15} style={{ color: "var(--app-muted)" }} />
          <input
            placeholder="Search name, phone, email, PAN, Aadhaar, client ID, city, rep..."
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
            value={clientTypeFilter}
            onChange={(e) => setClientTypeFilter(e.target.value)}
            title="Filter by Client Type"
          >
            <option value="all">All Client Types</option>
            <option value="individual">Individual</option>
            <option value="corporate">Corporate / Business</option>
            <option value="partnership">Partnership / LLP</option>
            <option value="trust">Trust / Society</option>
            <option value="huf">HUF</option>
          </select>

          <select
            className="matters-filter-select"
            value={kycFilter}
            onChange={(e) => setKycFilter(e.target.value)}
            title="Filter by KYC Status"
          >
            <option value="all">All KYC Statuses</option>
            <option value="verified">Verified (PAN recorded)</option>
            <option value="pending">Pending KYC</option>
          </select>

          <select
            className="matters-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            title="Filter by Status"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="archived">Archived / Inactive</option>
          </select>

          {availableCities.length > 1 && (
            <select
              className="matters-filter-select"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              title="Filter by City / Jurisdiction"
            >
              <option value="all">All Cities</option>
              {availableCities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}

          <select
            className="matters-filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            title="Sort clients"
          >
            <option value="nameAsc">Sort: Name (A → Z)</option>
            <option value="nameDesc">Sort: Name (Z → A)</option>
            <option value="matters">Sort: Active Matters (Most)</option>
            <option value="city">Sort: Territorial City</option>
            <option value="recent">Sort: Recently Added</option>
          </select>
        </div>
      </div>

      {/* Active Filter Feedback Chips & 1-Click Reset Bar */}
      {(search.trim() !== "" || clientTypeFilter !== "all" || kycFilter !== "all" || statusFilter !== "all" || cityFilter !== "all") && (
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

            {clientTypeFilter !== "all" && (
              <span className="task-active-chip">
                <span>Type: <strong style={{ textTransform: "capitalize" }}>{clientTypeFilter}</strong></span>
                <button type="button" onClick={() => setClientTypeFilter("all")} title="Remove client type filter">✕</button>
              </span>
            )}

            {kycFilter !== "all" && (
              <span className="task-active-chip">
                <span>KYC: <strong>{kycFilter === "verified" ? "Verified" : "Pending"}</strong></span>
                <button type="button" onClick={() => setKycFilter("all")} title="Remove KYC filter">✕</button>
              </span>
            )}

            {statusFilter !== "all" && (
              <span className="task-active-chip">
                <span>Status: <strong style={{ textTransform: "capitalize" }}>{statusFilter}</strong></span>
                <button type="button" onClick={() => setStatusFilter("all")} title="Remove status filter">✕</button>
              </span>
            )}

            {cityFilter !== "all" && (
              <span className="task-active-chip">
                <span>City: <strong>{cityFilter}</strong></span>
                <button type="button" onClick={() => setCityFilter("all")} title="Remove city filter">✕</button>
              </span>
            )}

            <button
              type="button"
              className="task-reset-filters-link"
              onClick={() => {
                setSearch("");
                setClientTypeFilter("all");
                setKycFilter("all");
                setStatusFilter("all");
                setCityFilter("all");
              }}
            >
              Reset to all clients
            </button>
          </div>
          <div style={{ fontSize: 11, color: "var(--app-muted)" }}>
            Found {totalClients} {totalClients === 1 ? "client" : "clients"}
          </div>
        </div>
      )}

      {/* ALL CLIENTS REGISTER (Cards Grid) */}
      <div>
        <div>
          {filteredAndSortedClients.length === 0 ? (
            <div className="panel" style={{ padding: 48, textAlign: "center", margin: "20px 0" }}>
              <Users size={44} style={{ color: "var(--app-muted)", margin: "0 auto 14px", display: "block" }} />
              <h3 style={{ margin: "0 0 8px", fontSize: 17, color: "var(--app-ink)" }}>No client records match criteria</h3>
              <p style={{ margin: "0 auto 20px", color: "var(--app-slate)", fontSize: 13, maxWidth: 440 }}>
                {search || clientTypeFilter !== "all" || kycFilter !== "all" || statusFilter !== "all" || cityFilter !== "all"
                  ? `No clients match your filter criteria. Try clearing search or adjusting filters.`
                  : "Register clients with verified KYC records, territorial jurisdiction, and case assignments."}
              </p>
              <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
                {(search || clientTypeFilter !== "all" || kycFilter !== "all" || statusFilter !== "all" || cityFilter !== "all") && (
                  <button
                    className="secondary-button"
                    onClick={() => {
                      setSearch("");
                      setClientTypeFilter("all");
                      setKycFilter("all");
                      setStatusFilter("all");
                      setCityFilter("all");
                    }}
                  >
                    Clear all filters
                  </button>
                )}
                <button className="primary-button" onClick={onAddClient}>
                  <Plus size={16} /> Add client
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="clients-grid-container">
                {pagedClients.map((client) => {
                  const cMatters = matters.filter((m) => m.client_id === client.id);
                  const isVerified = Boolean(client.pan_number);

                  return (
                    <div
                      key={client.id}
                      className="client-card-full"
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        background: "white",
                        border: "1px solid var(--app-border)",
                        borderRadius: 12,
                        padding: 20,
                        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                        transition: "all 0.2s ease",
                        cursor: "pointer",
                        position: "relative"
                      }}
                      onClick={() => {
                        if (onOpenClientDetail) {
                          onOpenClientDetail(client.id, client.name);
                        } else {
                          setSelectedId(client.id);
                          setViewMode("detail");
                        }
                      }}
                    >
                      {/* Top Badges */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 6 }}>
                        <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                          <span className={`status-chip ${client.status === "active" ? "teal" : "slate"}`}>
                            {client.status || "active"}
                          </span>
                          <span className="status-chip" style={{ background: "var(--app-canvas)", color: "var(--app-ink)", fontWeight: 600, textTransform: "capitalize" }}>
                            {client.client_type || "Individual"}
                          </span>
                          <span className={`status-chip ${isVerified ? "teal" : "coral"}`} style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                            {isVerified ? (
                              <>
                                <ShieldCheck size={11} /> KYC Verified
                              </>
                            ) : (
                              <>
                                <AlertCircle size={11} /> KYC Pending
                              </>
                            )}
                          </span>
                        </div>
                        <span style={{ fontSize: 10, fontFamily: "monospace", color: "var(--app-muted)" }}>
                          ID: {client.id.slice(0, 8)}
                        </span>
                      </div>

                      {/* Client Identity Header */}
                      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                        <span className="client-avatar teal" style={{ width: 42, height: 42, fontSize: 14, flexShrink: 0 }}>
                          {client.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <h3 style={{ margin: "0 0 2px", fontSize: 16, fontWeight: 700, color: "var(--app-ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {client.name}
                          </h3>
                          <small style={{ color: "var(--app-slate)", fontSize: 11, display: "block" }}>
                            {client.city ? `${client.city}, ` : ""}{client.state || "Maharashtra"} · {client.preferred_language || "English"}
                          </small>
                        </div>
                      </div>

                      {/* Contact & Jurisdiction Box */}
                      <div className="client-contact-box" style={{ background: "var(--app-canvas)", borderRadius: 8, padding: "10px 12px", marginBottom: 12, display: "grid", gap: 7, fontSize: 11 }}>
                        <div className="client-contact-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minWidth: 0 }}>
                          <span className="client-contact-label" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--app-slate)", flexShrink: 0 }}>
                            <Phone size={12} style={{ color: "var(--app-teal)", flexShrink: 0 }} />
                            <span>Phone:</span>
                          </span>
                          <div className="client-contact-value" style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0, justifyContent: "flex-end" }}>
                            {client.phone ? (
                              <>
                                <a
                                  href={`tel:${client.phone}`}
                                  style={{ color: "var(--app-ink)", textDecoration: "none", fontWeight: 700, whiteSpace: "nowrap" }}
                                  onClick={(e) => e.stopPropagation()}
                                  title={client.phone}
                                >
                                  {client.phone}
                                </a>
                                <a
                                  href={`https://wa.me/${client.phone.replace(/\D/g, "").length === 10 ? `91${client.phone.replace(/\D/g, "")}` : client.phone.replace(/\D/g, "")}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Chat on WhatsApp"
                                  style={{ color: "#16a34a", display: "inline-flex", alignItems: "center", flexShrink: 0 }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <MessageCircle size={13} />
                                </a>
                              </>
                            ) : (
                              <strong style={{ color: "var(--app-muted)" }}>Not recorded</strong>
                            )}
                          </div>
                        </div>

                        <div className="client-contact-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minWidth: 0 }}>
                          <span className="client-contact-label" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--app-slate)", flexShrink: 0 }}>
                            <Mail size={12} style={{ color: "var(--app-teal)", flexShrink: 0 }} />
                            <span>Email:</span>
                          </span>
                          <div className="client-contact-value" style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0, maxWidth: "68%", justifyContent: "flex-end", overflow: "hidden" }}>
                            {client.email ? (
                              <>
                                <a
                                  href={`mailto:${client.email}`}
                                  title={client.email}
                                  style={{ color: "var(--app-ink)", textDecoration: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0, display: "inline-block" }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {client.email}
                                </a>
                                <a
                                  href={`mailto:${client.email}`}
                                  title="Send Email"
                                  style={{ color: "var(--app-indigo)", display: "inline-flex", alignItems: "center", flexShrink: 0 }}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <Mail size={13} />
                                </a>
                              </>
                            ) : (
                              <span style={{ color: "var(--app-muted)" }}>Not recorded</span>
                            )}
                          </div>
                        </div>

                        <div className="client-contact-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minWidth: 0 }}>
                          <span className="client-contact-label" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--app-slate)", flexShrink: 0 }}>
                            <MapPin size={12} style={{ color: "var(--app-teal)", flexShrink: 0 }} />
                            <span>Territory:</span>
                          </span>
                          <div className="client-contact-value" style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            <strong style={{ color: "var(--app-ink)" }} title={`${client.city || "Pune"}${client.pincode ? ` (${client.pincode})` : ""}`}>
                              {client.city || "Pune"}{client.pincode ? ` (${client.pincode})` : ""}
                            </strong>
                          </div>
                        </div>

                        {client.physical_file_location && (
                          <div className="client-contact-row client-contact-row-rack" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minWidth: 0 }}>
                            <span className="client-contact-label" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--app-slate)", flexShrink: 0 }}>
                              <Archive size={12} style={{ color: "#d97706", flexShrink: 0 }} />
                              <span>Rack File:</span>
                            </span>
                            <div className="client-contact-value client-rack-value" style={{ minWidth: 0, maxWidth: "68%", overflow: "hidden" }}>
                              <span
                                className="client-rack-badge"
                                style={{
                                  color: "#92400e",
                                  background: "#fef3c7",
                                  padding: "2px 7px",
                                  borderRadius: 4,
                                  fontWeight: 600,
                                  fontSize: 10,
                                  maxWidth: "100%",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  display: "inline-block",
                                  border: "1px solid #fde68a"
                                }}
                                title={client.physical_file_location}
                              >
                                {client.physical_file_location}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Statutory KYC & Tax Tags */}
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12, fontSize: 11 }}>
                        <span style={{ background: client.pan_number ? "var(--app-teal-soft)" : "#fee2e2", color: client.pan_number ? "var(--app-teal)" : "#dc2626", padding: "2px 8px", borderRadius: 4, fontFamily: "monospace", fontSize: 10, fontWeight: 600 }}>
                          PAN: {client.pan_number || "Pending"}
                        </span>
                        {client.aadhaar_number && (
                          <span style={{ background: "#f1f5f9", color: "var(--app-slate)", padding: "2px 8px", borderRadius: 4, fontFamily: "monospace", fontSize: 10 }}>
                            Aadhaar: {client.aadhaar_number}
                          </span>
                        )}
                        {client.gstin && (
                          <span style={{ background: "#f1f5f9", color: "var(--app-slate)", padding: "2px 8px", borderRadius: 4, fontFamily: "monospace", fontSize: 10 }}>
                            GST: {client.gstin}
                          </span>
                        )}
                      </div>

                      {/* Connected Matters Bar */}
                      <div style={{ borderTop: "1px solid #edf0f2", paddingTop: 10, marginTop: "auto", marginBottom: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, marginBottom: 4 }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "var(--app-slate)", fontWeight: 600 }}>
                            <BriefcaseBusiness size={13} style={{ color: "var(--app-teal)" }} />
                            <span>Connected Matters</span>
                          </span>
                          <span className="badge" style={{ background: cMatters.length > 0 ? "var(--app-teal-soft)" : "var(--app-canvas)", color: cMatters.length > 0 ? "var(--app-teal)" : "var(--app-muted)", fontSize: 10 }}>
                            {cMatters.length} active
                          </span>
                        </div>
                        {cMatters.length > 0 ? (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
                            {cMatters.slice(0, 2).map((m) => (
                              <span
                                key={m.id}
                                style={{
                                  display: "inline-block",
                                  background: "var(--app-canvas)",
                                  border: "1px solid var(--app-border)",
                                  borderRadius: 4,
                                  padding: "2px 6px",
                                  fontSize: 10,
                                  color: "var(--app-ink)",
                                  maxWidth: "100%",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap"
                                }}
                                title={m.title}
                              >
                                {m.title}
                              </span>
                            ))}
                            {cMatters.length > 2 && (
                              <span style={{ fontSize: 10, color: "var(--app-muted)", alignSelf: "center", whiteSpace: "nowrap" }}>
                                +{cMatters.length - 2} more
                              </span>
                            )}
                          </div>
                        ) : (
                          <small style={{ color: "var(--app-muted)", fontSize: 10 }}>No connected matters recorded</small>
                        )}
                      </div>

                      {/* Card Action Footer */}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          borderTop: "1px solid #f1f5f9",
                          paddingTop: 10,
                          gap: 6,
                          flexWrap: "wrap"
                        }}
                      >
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="secondary-button small"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onOpenClientDetail) {
                                onOpenClientDetail(client.id, client.name);
                              } else {
                                setSelectedId(client.id);
                                setViewMode("detail");
                              }
                            }}
                            style={{ height: 28, fontSize: 11, padding: "0 8px", display: "inline-flex", alignItems: "center", gap: 4 }}
                          >
                            <Eye size={12} /> 360 View
                          </button>
                          {onAddMatterForClient && (
                            <button
                              type="button"
                              className="ghost-button small"
                              onClick={(e) => {
                                e.stopPropagation();
                                onAddMatterForClient(client.id);
                              }}
                              style={{ height: 28, fontSize: 11, padding: "0 8px", display: "inline-flex", alignItems: "center", gap: 3, color: "var(--app-teal)" }}
                            >
                              <Plus size={11} /> Matter
                            </button>
                          )}
                          {onAddInvoiceForClient && (
                            <button
                              type="button"
                              className="ghost-button small"
                              onClick={(e) => {
                                e.stopPropagation();
                                onAddInvoiceForClient(client.id);
                              }}
                              style={{ height: 28, fontSize: 11, padding: "0 8px", display: "inline-flex", alignItems: "center", gap: 3, color: "var(--app-slate)" }}
                            >
                              <CircleDollarSign size={11} /> Bill
                            </button>
                          )}
                        </div>

                        <div style={{ display: "flex", gap: 4 }}>
                          <button
                            type="button"
                            className="icon-button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditClient(client);
                            }}
                            title="Edit client profile"
                            style={{ width: 28, height: 28 }}
                          >
                            <SlidersHorizontal size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Universal Pagination */}
              <PaginationBar
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalClients}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                itemName="clients"
              />
            </>
          )}
        </div>
      </div>
    </>
  );
}
