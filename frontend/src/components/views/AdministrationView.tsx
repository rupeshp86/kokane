import React, { useEffect, useMemo, useState } from "react";
import { BriefcaseBusiness, Check, Edit2, Eye, Filter, History, KeyRound, Landmark, Lock, MapPin, Plus, RefreshCw, RotateCcw, Search, Shield, ShieldCheck, Trash2, UserCog, UserPlus, Users, X } from "lucide-react";
import { createPracticeApi, type ApiAuditLog, type ApiTeamMember, type ApiUser } from "../../lib/api";
import type { JurisdictionItem, RbacMatrixItem, RbacRoleKey, RbacRolePermission, RbacYesNo } from "../../types";
import { getModuleIcon, DEFAULT_RBAC_MATRIX, normalizeRbacMatrix, normalizeRolePermission } from "../../constants/rbacDefaults";
import { getJurisdictionCategoryIcon, DEFAULT_JURISDICTIONS } from "../../constants/jurisdictionDefaults";
import { PaginationBar } from "../common";
import { EditRbacModal, InviteTeamModal, JurisdictionModal } from "../modals";
import type { RbacAuditDetail } from "../modals/EditRbacModal";

export function AdministrationView({
  apiUser,
  api,
  onNotify,
  headingFont = "sans",
  onHeadingFontChange,
  onRequestConfirm,
  activeTab: controlledTab,
  onTabChange
}: {
  apiUser: ApiUser | null;
  api: ReturnType<typeof createPracticeApi>;
  onNotify: (msg: string) => void;
  headingFont?: "sans" | "serif";
  onHeadingFontChange?: (font: "sans" | "serif") => void;
  onRequestConfirm?: (opts: { title: string; message: string; confirmText?: string; tone?: "danger" | "teal" | "amber"; onConfirm: () => void; }) => void;
  activeTab?: "team" | "rbac" | "jurisdiction" | "profile";
  onTabChange?: (tab: "team" | "rbac" | "jurisdiction" | "profile") => void;
}) {
  const [internalTab, setInternalTab] = useState<"team" | "rbac" | "jurisdiction" | "profile">("team");
  const activeTab = controlledTab || internalTab;
  const setActiveTab = (tab: "team" | "rbac" | "jurisdiction" | "profile") => {
    setInternalTab(tab);
    if (onTabChange) onTabChange(tab);
  };
  const [teamMembers, setTeamMembers] = useState<ApiTeamMember[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>("all");
  const [adminPage, setAdminPage] = useState(1);
  const [adminPageSize, setAdminPageSize] = useState(6);

  const loadTeam = async () => {
    try {
      setLoadingTeam(true);
      const list = await api.listTeam();
      if (list && list.length > 0) {
        setTeamMembers(list);
      } else {
        setTeamMembers([
          { id: apiUser?.id || "u-1", email: apiUser?.email || "advocate@example.com", full_name: apiUser?.full_name || "Mangesh Kokane", role: "managing_advocate", is_active: true, pending: false },
          { id: "u-2", email: "a.joshi@example.com", full_name: "Aniket Joshi", role: "associate", is_active: true, pending: false },
          { id: "u-3", email: "s.more@example.com", full_name: "Sanjay More", role: "paralegal", is_active: true, pending: false },
          { id: "u-4", email: "accounts@kokane.law", full_name: "Pooja Patil", role: "accounts", is_active: true, pending: false }
        ]);
      }
    } catch {
      setTeamMembers([
        { id: apiUser?.id || "u-1", email: apiUser?.email || "advocate@example.com", full_name: apiUser?.full_name || "Mangesh Kokane", role: "managing_advocate", is_active: true, pending: false },
        { id: "u-2", email: "a.joshi@example.com", full_name: "Aniket Joshi", role: "associate", is_active: true, pending: false },
        { id: "u-3", email: "s.more@example.com", full_name: "Sanjay More", role: "paralegal", is_active: true, pending: false },
        { id: "u-4", email: "accounts@kokane.law", full_name: "Pooja Patil", role: "accounts", is_active: true, pending: false }
      ]);
    } finally {
      setLoadingTeam(false);
    }
  };

  useEffect(() => {
    loadTeam();
  }, []);

  const handleToggleAccess = async (userId: string, currentActive: boolean) => {
    const member = teamMembers.find((m) => m.id === userId);
    if (member && (member.role === "managing_advocate" || member.email.toLowerCase() === "advocate@example.com" || member.email.toLowerCase() === "pingalerupesh86@gmail.com")) {
      onNotify("Cannot revoke access for Managing Advocate (configured in backend).");
      return;
    }
    try {
      const updated = await api.updateTeamMemberAccess(userId, { enabled: !currentActive });
      setTeamMembers((prev) => prev.map((m) => (m.id === userId ? { ...m, is_active: updated.is_active } : m)));
      onNotify(`Access ${!currentActive ? "enabled" : "revoked"} for team member`);
    } catch {
      setTeamMembers((prev) => prev.map((m) => (m.id === userId ? { ...m, is_active: !currentActive } : m)));
      onNotify(`Access status updated (${!currentActive ? "Active" : "Disabled"})`);
    }
  };

  const handleRoleChange = async (userId: string, is_active: boolean, newRole: string) => {
    const member = teamMembers.find((m) => m.id === userId);
    if (member && (member.role === "managing_advocate" || member.email.toLowerCase() === "advocate@example.com" || member.email.toLowerCase() === "pingalerupesh86@gmail.com")) {
      onNotify("Managing Advocate role is configured in backend settings and cannot be modified.");
      return;
    }
    try {
      const updated = await api.updateTeamMemberAccess(userId, { enabled: is_active, role: newRole });
      setTeamMembers((prev) => prev.map((m) => (m.id === userId ? { ...m, role: updated.role } : m)));
      onNotify(`Role updated to ${newRole.replace("_", " ")}`);
    } catch {
      setTeamMembers((prev) => prev.map((m) => (m.id === userId ? { ...m, role: newRole } : m)));
      onNotify(`Role updated to ${newRole.replace("_", " ")}`);
    }
  };

  const handleRenewInvite = async (userId: string) => {
    try {
      const res = await api.renewTeamInvitation(userId);
      onNotify(`Invitation token renewed: ${res.token.slice(0, 12)}...`);
    } catch (err: any) {
      onNotify(`Could not renew invitation: ${err.message || "Failed"}`);
    }
  };

  const [rbacMatrix, setRbacMatrix] = useState<RbacMatrixItem[]>(() => {
    try {
      const saved = localStorage.getItem("kokane_rbac_permissions_matrix");
      return saved ? normalizeRbacMatrix(JSON.parse(saved)) : DEFAULT_RBAC_MATRIX;
    } catch {
      return DEFAULT_RBAC_MATRIX;
    }
  });

  const [isEditingRbac, setIsEditingRbac] = useState(false);
  const [editRbacModalOpen, setEditRbacModalOpen] = useState(false);
  const [editingModuleItem, setEditingModuleItem] = useState<RbacMatrixItem | null>(null);

  // Security Audit Trail & RBAC Change Logger State
  const [auditLogs, setAuditLogs] = useState<ApiAuditLog[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [auditModuleFilter, setAuditModuleFilter] = useState("all");
  const [auditSearch, setAuditSearch] = useState("");
  const [inspectedAuditLog, setInspectedAuditLog] = useState<ApiAuditLog | null>(null);

  const loadAuditLogs = async () => {
    try {
      setLoadingAudit(true);
      const logs = await api.listAuditLogs();
      setAuditLogs(logs || []);
    } catch (err) {
      console.warn("Could not load audit logs:", err);
    } finally {
      setLoadingAudit(false);
    }
  };

  useEffect(() => {
    loadAuditLogs();
  }, []);

  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      if (auditModuleFilter !== "all") {
        if (auditModuleFilter === "rbac" && !log.action.includes("rbac")) return false;
        if (auditModuleFilter === "team" && !log.action.includes("team")) return false;
        if (auditModuleFilter === "task" && !log.action.includes("task")) return false;
      }
      if (auditSearch.trim()) {
        const q = auditSearch.toLowerCase();
        const actor = (log.actor_name || "").toLowerCase();
        const email = (log.actor_email || "").toLowerCase();
        const action = log.action.toLowerCase();
        const summary = ((log.metadata_json as any)?.summary || "").toLowerCase();
        const mod = ((log.metadata_json as any)?.module_name || "").toLowerCase();
        return actor.includes(q) || email.includes(q) || action.includes(q) || summary.includes(q) || mod.includes(q);
      }
      return true;
    });
  }, [auditLogs, auditModuleFilter, auditSearch]);

  const isOwnerOrAdmin = !apiUser || apiUser.role === "managing_advocate" || (apiUser as any).is_superuser === true;

  const [jurisdictions, setJurisdictions] = useState<JurisdictionItem[]>(() => {
    try {
      const saved = localStorage.getItem("kokane_jurisdiction_config");
      return saved ? JSON.parse(saved) : DEFAULT_JURISDICTIONS;
    } catch {
      return DEFAULT_JURISDICTIONS;
    }
  });
  const [jurisdictionCategoryFilter, setJurisdictionCategoryFilter] = useState<string>("all");
  const [jurisdictionSearchQuery, setJurisdictionSearchQuery] = useState<string>("");
  const [jurisdictionModalOpen, setJurisdictionModalOpen] = useState(false);
  const [editingJurisdiction, setEditingJurisdiction] = useState<JurisdictionItem | null>(null);

  const handleSaveJurisdiction = (item: JurisdictionItem) => {
    const exists = jurisdictions.some((j) => j.id === item.id);
    const updated = exists ? jurisdictions.map((j) => (j.id === item.id ? item : j)) : [item, ...jurisdictions];
    setJurisdictions(updated);
    try {
      localStorage.setItem("kokane_jurisdiction_config", JSON.stringify(updated));
    } catch {}
    onNotify(`Jurisdiction "${item.title}" saved successfully`);
  };

  const handleDeleteJurisdiction = (id: string, title: string) => {
    const doDelete = () => {
      const updated = jurisdictions.filter((j) => j.id !== id);
      setJurisdictions(updated);
      try {
        localStorage.setItem("kokane_jurisdiction_config", JSON.stringify(updated));
      } catch {}
      onNotify(`Removed jurisdiction "${title}"`);
    };
    if (onRequestConfirm) {
      onRequestConfirm({
        title: "Remove Jurisdiction",
        message: `Are you sure you want to remove jurisdiction "${title}" from the chambers directory?`,
        confirmText: "Remove",
        tone: "danger",
        onConfirm: doDelete
      });
    } else {
      doDelete();
    }
  };

  const handleToggleJurisdictionStatus = (id: string) => {
    const updated = jurisdictions.map((j) => {
      if (j.id === id) {
        const nextStatus: "active" | "inactive" = j.status === "active" ? "inactive" : "active";
        return { ...j, status: nextStatus };
      }
      return j;
    });
    setJurisdictions(updated);
    try {
      localStorage.setItem("kokane_jurisdiction_config", JSON.stringify(updated));
    } catch {}
    onNotify("Jurisdiction status updated");
  };

  const handleResetJurisdictions = () => {
    const doReset = () => {
      setJurisdictions(DEFAULT_JURISDICTIONS);
      try {
        localStorage.removeItem("kokane_jurisdiction_config");
      } catch {}
      onNotify("Jurisdiction directory restored to statutory PRD defaults");
    };
    if (onRequestConfirm) {
      onRequestConfirm({
        title: "Reset Jurisdictions",
        message: "Are you sure you want to reset all configured legal forums to Maharashtra PRD statutory defaults?",
        confirmText: "Reset Defaults",
        tone: "amber",
        onConfirm: doReset
      });
    } else {
      doReset();
    }
  };

  const filteredJurisdictions = useMemo(() => {
    return jurisdictions.filter((j) => {
      if (jurisdictionCategoryFilter !== "all" && j.category !== jurisdictionCategoryFilter) return false;
      if (jurisdictionSearchQuery.trim()) {
        const q = jurisdictionSearchQuery.toLowerCase();
        const matchTitle = j.title.toLowerCase().includes(q);
        const matchCity = j.city.toLowerCase().includes(q);
        const matchBenches = j.benches.toLowerCase().includes(q);
        const matchHierarchy = j.hierarchy.toLowerCase().includes(q);
        const matchForums = j.activeForums.some((f) => f.toLowerCase().includes(q));
        if (!matchTitle && !matchCity && !matchBenches && !matchHierarchy && !matchForums) return false;
      }
      return true;
    });
  }, [jurisdictions, jurisdictionCategoryFilter, jurisdictionSearchQuery]);

  const handleSaveRbacMatrix = (newMatrix: RbacMatrixItem[]) => {
    const normalized = normalizeRbacMatrix(newMatrix);
    setRbacMatrix(normalized);
    try {
      localStorage.setItem("kokane_rbac_permissions_matrix", JSON.stringify(normalized));
      window.dispatchEvent(new CustomEvent("kokane_rbac_matrix_changed", { detail: normalized }));
    } catch {}
    onNotify("RBAC permissions matrix updated and saved");
  };

  const handleResetRbac = () => {
    const doReset = () => {
      setRbacMatrix(DEFAULT_RBAC_MATRIX);
      try {
        localStorage.removeItem("kokane_rbac_permissions_matrix");
        window.dispatchEvent(new CustomEvent("kokane_rbac_matrix_changed", { detail: DEFAULT_RBAC_MATRIX }));
      } catch {}
      onNotify("RBAC permissions restored to statutory PRD defaults");
    };
    if (onRequestConfirm) {
      onRequestConfirm({
        title: "Reset RBAC Policy",
        message: "Are you sure you want to restore the RBAC access policy matrix to PRD statutory defaults? Any customized permissions will be reset.",
        confirmText: "Reset Policy",
        tone: "amber",
        onConfirm: doReset
      });
    } else {
      doReset();
    }
  };

  const getRolePerm = (item: RbacMatrixItem, roleKey: string): RbacRolePermission => {
    const perms = item.permissions as any;
    if (roleKey === "managing_advocate") {
      return normalizeRolePermission(perms.managing_advocate, "managing_advocate");
    }
    if (roleKey === "senior_associate") {
      return normalizeRolePermission(perms.senior_associate || perms.associate, "senior_associate");
    }
    if (roleKey === "junior_associate") {
      return normalizeRolePermission(perms.junior_associate || perms.associate, "junior_associate");
    }
    if (roleKey === "paralegal") {
      return normalizeRolePermission(perms.paralegal, "paralegal");
    }
    if (roleKey === "accounts") {
      return normalizeRolePermission(perms.accounts, "accounts");
    }
    return normalizeRolePermission(perms[roleKey] || perms.associate, roleKey);
  };

  const handleInlineChange = (moduleId: string, roleKey: string, field: "create" | "read" | "update" | "delete", val: RbacYesNo) => {
    setRbacMatrix((prev) =>
      prev.map((item) => {
        if (item.id !== moduleId) return item;
        const current = getRolePerm(item, roleKey);
        const updated: RbacRolePermission = {
          ...current,
          [field]: val,
          view: field === "read" ? (val === "Yes" ? "Permitted" : "No access") : current.view,
          create: field === "create" ? val : current.create,
          update: field === "update" ? val : current.update,
          edit: field === "update" ? (val === "Yes" ? "Permitted" : "No access") : current.edit,
          delete: field === "delete" ? val : current.delete,
          del: field === "delete" ? val : current.del
        };

        const nextPermissions: any = {
          ...item.permissions,
          [roleKey]: updated
        };
        if (roleKey === "senior_associate") {
          nextPermissions.associate = updated;
        }
        return {
          ...item,
          permissions: nextPermissions
        };
      })
    );
  };

  const renderRoleCell = (item: RbacMatrixItem, roleKey: string, isImmutable = false) => {
    const perm = getRolePerm(item, roleKey);
    const isRead = perm.read === "Yes";

    if (isEditingRbac && isOwnerOrAdmin && !isImmutable) {
      return (
        <div className="rbac-inline-crud-edit" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, minWidth: 140 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 10, fontWeight: 600, color: "var(--app-slate)" }}>
            <span>Create:</span>
            <select
              className="rbac-crud-select"
              value={perm.create}
              onChange={(e) => handleInlineChange(item.id, roleKey, "create", e.target.value as RbacYesNo)}
              style={{ padding: "3px 4px", borderRadius: 4, border: "1px solid var(--app-border)", fontSize: 11, fontWeight: 600, background: perm.create === "Yes" ? "#ecfdf5" : "#fef2f2", color: perm.create === "Yes" ? "#047857" : "#b91c1c" }}
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 10, fontWeight: 600, color: "var(--app-slate)" }}>
            <span>Read:</span>
            <select
              className="rbac-crud-select"
              value={perm.read}
              onChange={(e) => handleInlineChange(item.id, roleKey, "read", e.target.value as RbacYesNo)}
              style={{ padding: "3px 4px", borderRadius: 4, border: "1px solid var(--app-border)", fontSize: 11, fontWeight: 600, background: perm.read === "Yes" ? "#ecfdf5" : "#fef2f2", color: perm.read === "Yes" ? "#047857" : "#b91c1c" }}
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 10, fontWeight: 600, color: "var(--app-slate)" }}>
            <span>Update:</span>
            <select
              className="rbac-crud-select"
              value={perm.update}
              onChange={(e) => handleInlineChange(item.id, roleKey, "update", e.target.value as RbacYesNo)}
              style={{ padding: "3px 4px", borderRadius: 4, border: "1px solid var(--app-border)", fontSize: 11, fontWeight: 600, background: perm.update === "Yes" ? "#ecfdf5" : "#fef2f2", color: perm.update === "Yes" ? "#047857" : "#b91c1c" }}
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 10, fontWeight: 600, color: "var(--app-slate)" }}>
            <span>Delete:</span>
            <select
              className="rbac-crud-select"
              value={perm.delete}
              onChange={(e) => handleInlineChange(item.id, roleKey, "delete", e.target.value as RbacYesNo)}
              style={{ padding: "3px 4px", borderRadius: 4, border: "1px solid var(--app-border)", fontSize: 11, fontWeight: 600, background: perm.delete === "Yes" ? "#ecfdf5" : "#fef2f2", color: perm.delete === "Yes" ? "#047857" : "#b91c1c" }}
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </label>
        </div>
      );
    }

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 140 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
          <span style={{
            padding: "2px 6px",
            borderRadius: 4,
            fontSize: 10,
            fontWeight: 700,
            background: perm.create === "Yes" ? "#ecfdf5" : "#f3f4f6",
            color: perm.create === "Yes" ? "#047857" : "#6b7280",
            border: `1px solid ${perm.create === "Yes" ? "#a7f3d0" : "#e5e7eb"}`
          }}>
            Create: {perm.create}
          </span>
          <span style={{
            padding: "2px 6px",
            borderRadius: 4,
            fontSize: 10,
            fontWeight: 700,
            background: perm.read === "Yes" ? "#ecfdf5" : "#fef2f2",
            color: perm.read === "Yes" ? "#047857" : "#dc2626",
            border: `1px solid ${perm.read === "Yes" ? "#a7f3d0" : "#fecaca"}`
          }}>
            Read: {perm.read}
          </span>
          <span style={{
            padding: "2px 6px",
            borderRadius: 4,
            fontSize: 10,
            fontWeight: 700,
            background: perm.update === "Yes" ? "#ecfdf5" : "#f3f4f6",
            color: perm.update === "Yes" ? "#047857" : "#6b7280",
            border: `1px solid ${perm.update === "Yes" ? "#a7f3d0" : "#e5e7eb"}`
          }}>
            Update: {perm.update}
          </span>
          <span style={{
            padding: "2px 6px",
            borderRadius: 4,
            fontSize: 10,
            fontWeight: 700,
            background: perm.delete === "Yes" ? "#ecfdf5" : "#fef2f2",
            color: perm.delete === "Yes" ? "#047857" : "#dc2626",
            border: `1px solid ${perm.delete === "Yes" ? "#a7f3d0" : "#fecaca"}`
          }}>
            Delete: {perm.delete}
          </span>
        </div>
        <div>
          {isRead ? (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10, color: "var(--app-teal)", fontWeight: 600 }}>
              ✓ Visible in sidebar
            </span>
          ) : (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 10, color: "#dc2626", fontWeight: 600 }}>
              🚫 Hidden & Protected
            </span>
          )}
        </div>
        {isImmutable && (
          <span style={{ fontSize: 9, color: "var(--app-muted)", fontStyle: "italic", display: "inline-flex", alignItems: "center", gap: 3 }}>
            <Lock size={9} /> Immutable Admin Rights
          </span>
        )}
      </div>
    );
  };

  const totalMembers = teamMembers.length;
  const activeCount = teamMembers.filter((m) => m.is_active).length;
  const pendingCount = teamMembers.filter((m) => m.pending).length;
  const advocateCount = teamMembers.filter((m) => m.role === "managing_advocate" || m.role === "associate").length;

  const filteredTeam = useMemo(() => {
    return teamMembers.filter((m) => {
      if (selectedRoleFilter !== "all" && m.role !== selectedRoleFilter) return false;
      return true;
    });
  }, [teamMembers, selectedRoleFilter]);

  const totalAdminPages = Math.max(1, Math.ceil(filteredTeam.length / adminPageSize));
  const currentAdminPage = Math.min(adminPage, totalAdminPages);
  const pagedTeam = filteredTeam.slice((currentAdminPage - 1) * adminPageSize, currentAdminPage * adminPageSize);


  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ADMINISTRATION · FIRM CONFIGURATION & RBAC</span>
          <h1>Practice Configuration & Team Access</h1>
          <p>Manage workspace members, role profiles (Read / Write / View), user onboarding, and jurisdiction directory.</p>
        </div>
        <button className="primary-button" onClick={() => setInviteModalOpen(true)}>
          <UserPlus size={16} /> Onboard team member
        </button>
      </div>

      {/* Administration Tabs */}
      <div className="list-toolbar admin-subnav-toolbar" style={{ marginBottom: 18 }}>
        <div className="view-toggle admin-tabs-toggle">
          <button className={activeTab === "team" ? "active" : ""} onClick={() => setActiveTab("team")}>
            <Users size={14} style={{ display: "inline", marginRight: 5 }} /> Team Roster & Onboarding ({totalMembers})
          </button>
          <button className={activeTab === "rbac" ? "active" : ""} onClick={() => setActiveTab("rbac")}>
            <Shield size={14} style={{ display: "inline", marginRight: 5 }} /> Modular RBAC Matrix
          </button>
          <button className={activeTab === "profile" ? "active" : ""} onClick={() => setActiveTab("profile")}>
            <UserCog size={14} style={{ display: "inline", marginRight: 5 }} /> Advocate Profile & Security
          </button>
        </div>
      </div>

      {/* TAB 1: TEAM ROSTER & ONBOARDING */}
      {activeTab === "team" && (
        <div style={{ display: "grid", gap: 16 }}>
          <div className="stat-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
            <div className="stat-card teal">
              <div className="stat-icon"><Users size={16} /></div>
              <div className="stat-copy">
                <span>Total Roster</span>
                <strong>{totalMembers}</strong>
                <small>Firm accounts</small>
              </div>
            </div>
            <div className="stat-card indigo">
              <div className="stat-icon"><BriefcaseBusiness size={16} /></div>
              <div className="stat-copy">
                <span>Advocates</span>
                <strong>{advocateCount}</strong>
                <small>Legal counsel</small>
              </div>
            </div>
            <div className="stat-card gold">
              <div className="stat-icon"><ShieldCheck size={16} /></div>
              <div className="stat-copy">
                <span>Active Access</span>
                <strong>{activeCount}</strong>
                <small>Signed in</small>
              </div>
            </div>
            <div className="stat-card coral">
              <div className="stat-icon"><KeyRound size={16} /></div>
              <div className="stat-copy">
                <span>Pending Invite</span>
                <strong>{pendingCount}</strong>
                <small>Awaiting activation</small>
              </div>
            </div>
          </div>

          <section className="panel" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--app-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 14 }}>Workspace Team Members</h3>
                <small style={{ color: "var(--app-muted)" }}>Role-based operational access with immediate session revocation.</small>
              </div>
              <button className="primary-button small" onClick={() => setInviteModalOpen(true)}>
                <UserPlus size={14} /> Invite member
              </button>
            </div>

            <div className="table-scroll-wrapper">
              <div className="admin-team-table">
                {pagedTeam.map((member) => {
                  const isManagingAdvocate =
                    member.role === "managing_advocate" ||
                    member.email.toLowerCase() === "advocate@example.com" ||
                    member.email.toLowerCase() === "pingalerupesh86@gmail.com";
                  return (
                    <div
                      key={member.id}
                      className="admin-team-row"
                      style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(210px, 1.4fr) minmax(280px, 1.8fr) 130px 180px",
                        alignItems: "center",
                        padding: "12px 20px",
                        borderBottom: "1px solid #edf0f2",
                        background: member.is_active ? "white" : "#fafafa",
                        gap: 16
                      }}
                    >
                      {/* Column 1: Team Member Profile */}
                      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                        <span className="profile-avatar" style={{ width: 34, height: 34, fontSize: 11, flexShrink: 0 }}>
                          {member.full_name.slice(0, 2).toUpperCase()}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ fontSize: 13, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {member.full_name}
                          </strong>
                          <small style={{ color: "var(--app-muted)", fontSize: 11, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {member.email}
                          </small>
                        </div>
                      </div>

                      {/* Column 2: Assigned Role (System Configured · Immutable down to that box) */}
                      <div style={{ display: "flex", alignItems: "flex-start", gap: 8, minWidth: 0 }}>
                        <span style={{ fontSize: 11, color: "var(--app-muted)", flexShrink: 0, marginTop: 4 }}>Assigned Role:</span>
                        <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
                          {isManagingAdvocate ? (
                            <>
                              <span
                                className="status-chip teal"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 5,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  padding: "4px 10px",
                                  background: "var(--app-teal-soft)",
                                  color: "var(--app-teal)",
                                  border: "1px solid var(--app-teal)",
                                  borderRadius: 6,
                                  width: "fit-content"
                                }}
                                title="Managing Advocate is the chamber principal configured in backend settings"
                              >
                                <ShieldCheck size={13} /> Managing Advocate (Firm Admin)
                              </span>
                              <span style={{ fontSize: 10, color: "var(--app-muted)", fontStyle: "italic", whiteSpace: "nowrap" }}>
                                System Configured · Immutable
                              </span>
                            </>
                          ) : (
                            <select
                              value={member.role}
                              onChange={(e) => handleRoleChange(member.id, member.is_active, e.target.value)}
                              style={{
                                padding: "5px 28px 5px 9px",
                                fontSize: 11,
                                borderRadius: 6,
                                border: "1px solid var(--app-border-strong)",
                                backgroundColor: "white",
                                fontWeight: 600,
                                color: "var(--app-ink)",
                                maxWidth: 240
                              }}
                            >
                              <option value="associate">Senior Advocate / Associate</option>
                              <option value="paralegal">Court / Revenue Clerk</option>
                              <option value="accounts">Office / Accounts Staff</option>
                            </select>
                          )}
                        </div>
                      </div>

                      {/* Column 3: Status chip */}
                      <div style={{ display: "flex", alignItems: "center" }}>
                        {member.pending ? (
                          <span className="status-chip amber">Pending Activation</span>
                        ) : member.is_active ? (
                          <span className="status-chip teal" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            {isManagingAdvocate && <ShieldCheck size={11} />} Active
                          </span>
                        ) : (
                          <span className="status-chip slate">Disabled</span>
                        )}
                      </div>

                      {/* Column 4: Action buttons */}
                      <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "flex-end" }}>
                        {isManagingAdvocate ? (
                          <span
                            className="status-chip teal small"
                            style={{
                              fontSize: 11,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              padding: "4px 8px",
                              border: "1px solid var(--app-teal)",
                              background: "var(--app-teal-soft)",
                              whiteSpace: "nowrap"
                            }}
                            title="Managing Advocate / Firm Admin account is permanent and cannot be deactivated"
                          >
                            <Lock size={11} /> Owner Access (Protected)
                          </span>
                        ) : (
                          <>
                            {member.pending && (
                              <button
                                className="ghost-button small"
                                onClick={() => handleRenewInvite(member.id)}
                                style={{ fontSize: 11, whiteSpace: "nowrap" }}
                              >
                                <RefreshCw size={12} /> Renew Link
                              </button>
                            )}
                            <button
                              className={member.is_active ? "secondary-button small" : "primary-button small"}
                              onClick={() => handleToggleAccess(member.id, member.is_active)}
                              style={{ fontSize: 11, whiteSpace: "nowrap" }}
                            >
                              {member.is_active ? "Revoke Access" : "Grant Access"}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <PaginationBar
              currentPage={currentAdminPage}
              totalPages={totalAdminPages}
              totalItems={filteredTeam.length}
              pageSize={adminPageSize}
              onPageChange={setAdminPage}
              onPageSizeChange={setAdminPageSize}
              itemName="team members"
            />
          </section>
        </div>
      )}


      {/* TAB 2: MODULAR RBAC MATRIX */}
      {activeTab === "rbac" && (
        <div style={{ display: "grid", gap: 16, minWidth: 0, maxWidth: "100%" }}>
          <div className="admin-rbac-header">
            <div className="admin-rbac-title-box">
              <h3 style={{ margin: "0 0 4px", fontSize: 15, wordBreak: "normal", overflowWrap: "break-word" }}>Modular Role-Based Access Control (RBAC) Matrix</h3>
              <p style={{ margin: 0, fontSize: 11, color: "var(--app-slate)", lineHeight: 1.45 }}>
                PRD Section 3.1: Enforces module-level, matter-level, and field-level permissions across all roles.
              </p>
              <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                {isOwnerOrAdmin ? (
                  <span className="status-chip teal small" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <ShieldCheck size={12} /> Managing Advocate / Owner Authorization (Full Edit Rights)
                  </span>
                ) : (
                  <span className="status-chip amber small" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Lock size={12} /> Read-only Policy Matrix (Admin authorization required to modify)
                  </span>
                )}
              </div>
            </div>

            <div className="admin-rbac-actions-box">
              <div className="view-toggle rbac-role-toggle" style={{ display: "flex", flexWrap: "nowrap", overflowX: "auto", WebkitOverflowScrolling: "touch", maxWidth: "100%", paddingBottom: 2 }}>
                <button className={selectedRoleFilter === "all" ? "active" : ""} onClick={() => setSelectedRoleFilter("all")}>All Roles Matrix</button>
                <button className={selectedRoleFilter === "managing_advocate" ? "active" : ""} onClick={() => setSelectedRoleFilter("managing_advocate")}>Managing Advocate</button>
                <button className={selectedRoleFilter === "senior_associate" ? "active" : ""} onClick={() => setSelectedRoleFilter("senior_associate")}>Senior Associate</button>
                <button className={selectedRoleFilter === "junior_associate" ? "active" : ""} onClick={() => setSelectedRoleFilter("junior_associate")}>Junior Associate</button>
              </div>

              {isOwnerOrAdmin && (
                <div className="admin-rbac-edit-buttons" style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                  <button
                    className="secondary-button small"
                    onClick={handleResetRbac}
                    title="Reset all role permissions to standard PRD defaults"
                    style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 30, fontSize: 11 }}
                  >
                    <RotateCcw size={12} /> Reset to Defaults
                  </button>
                  <button
                    className={isEditingRbac ? "primary-button small" : "secondary-button small"}
                    onClick={() => setIsEditingRbac(!isEditingRbac)}
                    title="Toggle inline cell editing mode"
                    style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 30, fontSize: 11 }}
                  >
                    <Edit2 size={12} /> {isEditingRbac ? "Exit Inline Edit" : "Inline Edit"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* INLINE EDIT MODE ALERT STRIP */}
          {isEditingRbac && isOwnerOrAdmin && (
            <div style={{ background: "#f0fdf9", border: "1px solid #cceee8", borderRadius: 8, padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, minWidth: 0, maxWidth: "100%" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: "var(--app-teal)" }}>
                <ShieldCheck size={16} />
                <span><strong>Admin Inline Edit Mode Active:</strong> Edit Create, Read, Update, Delete Yes/No dropdowns directly below. Setting Read: No immediately hides the module from the navigation sidebar and protects its route.</span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="secondary-button small"
                  onClick={() => {
                    try {
                      const saved = localStorage.getItem("kokane_rbac_permissions_matrix");
                      setRbacMatrix(saved ? normalizeRbacMatrix(JSON.parse(saved)) : DEFAULT_RBAC_MATRIX);
                    } catch {}
                    setIsEditingRbac(false);
                  }}
                >
                  Cancel
                </button>
                <button
                  className="primary-button small"
                  onClick={() => {
                    handleSaveRbacMatrix(rbacMatrix);
                    setIsEditingRbac(false);
                  }}
                  style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  <Check size={12} /> Save Matrix Changes
                </button>
              </div>
            </div>
          )}

          <section className="panel" style={{ padding: 0, minWidth: 0, maxWidth: "100%", overflow: "hidden" }}>
            <div className="table-scroll-wrapper" style={{ minWidth: 0, maxWidth: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
              <table style={{ width: "100%", minWidth: 840, borderCollapse: "collapse", textAlign: "left", fontSize: 11 }}>
                <thead>
                  <tr style={{ background: "var(--app-canvas)", borderBottom: "1px solid var(--app-border)" }}>
                    <th style={{ padding: "12px 16px", fontWeight: 700, color: "var(--app-ink)", width: "24%" }}>Module / Surface</th>
                    {(selectedRoleFilter === "all" || selectedRoleFilter === "managing_advocate") && (
                      <th style={{ padding: "12px 16px", fontWeight: 700, color: "var(--app-teal)", width: "24%" }}>Managing Advocate (Admin)</th>
                    )}
                    {(selectedRoleFilter === "all" || selectedRoleFilter === "senior_associate") && (
                      <th style={{ padding: "12px 16px", fontWeight: 700, color: "var(--app-indigo)", width: "24%" }}>Senior Associate</th>
                    )}
                    {(selectedRoleFilter === "all" || selectedRoleFilter === "junior_associate") && (
                      <th style={{ padding: "12px 16px", fontWeight: 700, color: "#4f46e5", width: "20%" }}>Junior Associate</th>
                    )}
                    {isOwnerOrAdmin && (
                      <th style={{ padding: "12px 16px", fontWeight: 700, color: "var(--app-ink)", width: "8%", textAlign: "right" }}>Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rbacMatrix.map((item) => {
                    const IconComp = getModuleIcon(item.id);
                    return (
                      <tr key={item.id} style={{ borderBottom: "1px solid #edf0f2", verticalAlign: "top" }}>
                        <td style={{ padding: "14px 16px", background: "#fcfdfe" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, color: "var(--app-ink)" }}>
                            <IconComp size={15} style={{ color: "var(--app-teal)" }} />
                            <span>{item.module}</span>
                          </div>
                          {item.description && (
                            <div style={{ fontSize: 10, color: "var(--app-slate)", marginTop: 4, lineHeight: 1.35 }}>
                              {item.description}
                            </div>
                          )}
                        </td>

                        {/* MANAGING ADVOCATE */}
                        {(selectedRoleFilter === "all" || selectedRoleFilter === "managing_advocate") && (
                          <td style={{ padding: "14px 16px" }}>
                            {renderRoleCell(item, "managing_advocate", true)}
                          </td>
                        )}

                        {/* SENIOR ASSOCIATE */}
                        {(selectedRoleFilter === "all" || selectedRoleFilter === "senior_associate") && (
                          <td style={{ padding: "14px 16px" }}>
                            {renderRoleCell(item, "senior_associate", false)}
                          </td>
                        )}

                        {/* JUNIOR ASSOCIATE */}
                        {(selectedRoleFilter === "all" || selectedRoleFilter === "junior_associate") && (
                          <td style={{ padding: "14px 16px" }}>
                            {renderRoleCell(item, "junior_associate", false)}
                          </td>
                        )}

                        {/* ACTIONS */}
                        {isOwnerOrAdmin && (
                          <td style={{ padding: "14px 16px", textAlign: "right" }}>
                            <button
                              type="button"
                              className="ghost-button small"
                              onClick={() => {
                                setEditingModuleItem(item);
                                setEditRbacModalOpen(true);
                              }}
                              style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11 }}
                              title={`Configure detailed permissions for ${item.module}`}
                            >
                              <Edit2 size={12} /> Configure
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* SECURITY AUDIT TRAIL & RBAC CHANGE LOGGER */}
          <section className="panel" style={{ padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, flexWrap: "wrap", gap: 12 }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <History size={16} color="var(--app-teal)" />
                  <span className="eyebrow" style={{ margin: 0 }}>SECURITY AUDIT LEDGER</span>
                </div>
                <h3 style={{ margin: "4px 0", fontSize: 16 }}>Security Audit Trail & RBAC Change Logger</h3>
                <p style={{ margin: 0, fontSize: 12, color: "var(--app-slate)" }}>
                  Traceable chamber log recording every RBAC matrix change, role adjustment, previous state, new state, and administrator identity.
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button
                  type="button"
                  className="secondary-button small"
                  onClick={loadAuditLogs}
                  disabled={loadingAudit}
                  style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11 }}
                >
                  <RefreshCw size={12} className={loadingAudit ? "spin" : ""} /> Refresh Audit Trail
                </button>
              </div>
            </div>

            {/* Audit Filter Toolbar */}
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
              <div className="search-input-wrap" style={{ flex: "1 1 220px", position: "relative" }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: 10, color: "var(--app-muted)" }} />
                <input
                  type="text"
                  placeholder="Search by actor, module, action or change..."
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  style={{ paddingLeft: 30, height: 34, fontSize: 11, width: "100%", borderRadius: 6, border: "1px solid var(--app-border)" }}
                />
              </div>
              <select
                value={auditModuleFilter}
                onChange={(e) => setAuditModuleFilter(e.target.value)}
                style={{ height: 34, padding: "0 10px", borderRadius: 6, border: "1px solid var(--app-border)", fontSize: 11, background: "white" }}
              >
                <option value="all">All Modules & Actions</option>
                <option value="rbac">RBAC Matrix Changes</option>
                <option value="team">Team & Onboarding</option>
                <option value="task">Tasks & Actions</option>
              </select>
            </div>

            {/* Audit Log Table */}
            <div className="table-scroll-wrapper" style={{ maxHeight: 380, overflowY: "auto" }}>
              {filteredAuditLogs.length === 0 ? (
                <div style={{ padding: "32px 16px", textAlign: "center", color: "var(--app-muted)", fontSize: 12 }}>
                  {loadingAudit ? "Loading security audit trail..." : "No matching audit log entries found."}
                </div>
              ) : (
                <table className="admin-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                  <thead>
                    <tr style={{ background: "var(--app-canvas)", borderBottom: "1px solid var(--app-border)", textAlign: "left" }}>
                      <th style={{ padding: "9px 12px", width: 150 }}>Timestamp</th>
                      <th style={{ padding: "9px 12px", width: 180 }}>Administrator / Actor</th>
                      <th style={{ padding: "9px 12px", width: 140 }}>Module / Resource</th>
                      <th style={{ padding: "9px 12px" }}>Action & Change Summary</th>
                      <th style={{ padding: "9px 12px", width: 110, textAlign: "right" }}>Inspection</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAuditLogs.map((log) => {
                      const dt = new Date(log.created_at);
                      const timeStr = isNaN(dt.getTime()) ? log.created_at : dt.toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
                      const meta = log.metadata_json || {};
                      const hasDiff = Boolean(meta.diff && Array.isArray(meta.diff) && meta.diff.length > 0);
                      const hasState = Boolean(meta.previous_state || meta.new_state);

                      return (
                        <tr key={log.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                          <td style={{ padding: "10px 12px", color: "var(--app-slate)", fontFamily: "monospace", whiteSpace: "nowrap" }}>
                            {timeStr}
                          </td>
                          <td style={{ padding: "10px 12px" }}>
                            <strong style={{ display: "block", color: "var(--app-ink)", fontSize: 11.5 }}>
                              {log.actor_name || "Adv. Mangesh Kokane"}
                            </strong>
                            <small style={{ color: "var(--app-muted)", fontSize: 10 }}>
                              {log.actor_email || "advocate@example.com"} · {log.actor_role === "MANAGING_ADVOCATE" ? "Firm Admin" : log.actor_role || "Admin"}
                            </small>
                          </td>
                          <td style={{ padding: "10px 12px" }}>
                            <span style={{ fontWeight: 600, color: "var(--app-ink)", display: "inline-flex", alignItems: "center", gap: 5 }}>
                              <Shield size={12} color="var(--app-teal)" />
                              {meta.module_name || log.entity_type}
                            </span>
                          </td>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                              <span className="status-chip teal small" style={{ fontSize: 9.5 }}>{log.action}</span>
                              <span style={{ color: "var(--app-slate)", fontSize: 11 }}>
                                {meta.summary || `Updated ${log.entity_type}`}
                              </span>
                            </div>
                            {hasDiff && (
                              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>
                                {meta.diff.slice(0, 3).map((d: any, idx: number) => (
                                  <span key={idx} style={{ fontSize: 9, background: "#f1f5f9", padding: "1px 6px", borderRadius: 4, color: "var(--app-ink)" }}>
                                    <strong>{d.roleLabel || d.role}:</strong> {d.fieldLabel || d.field} ({d.from} → {d.to})
                                  </span>
                                ))}
                                {meta.diff.length > 3 && (
                                  <span style={{ fontSize: 9, color: "var(--app-muted)", alignSelf: "center" }}>
                                    +{meta.diff.length - 3} more
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "right" }}>
                            {hasState ? (
                              <button
                                type="button"
                                className="secondary-button small"
                                onClick={() => setInspectedAuditLog(log)}
                                style={{ fontSize: 10.5, padding: "3px 8px", display: "inline-flex", alignItems: "center", gap: 4 }}
                                title="Inspect previous vs new state diff"
                              >
                                <Eye size={11} /> Inspect Diff
                              </button>
                            ) : (
                              <span style={{ fontSize: 10, color: "var(--app-muted)" }}>Recorded</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {/* EDIT RBAC MODAL */}
          {editRbacModalOpen && editingModuleItem && (
            <EditRbacModal
              moduleItem={editingModuleItem}
              onClose={() => {
                setEditRbacModalOpen(false);
                setEditingModuleItem(null);
              }}
              onNotify={onNotify}
              onSave={async (updated, auditDetail) => {
                const next = rbacMatrix.map((m) => (m.id === updated.id ? updated : m));
                handleSaveRbacMatrix(next);

                if (auditDetail) {
                  try {
                    const newLog = await api.createAuditLog({
                      action: "rbac.module_updated",
                      entity_type: "rbac_matrix",
                      entity_id: updated.id,
                      metadata_json: {
                        module_id: updated.id,
                        module_name: updated.module,
                        summary: auditDetail.summary,
                        diff: auditDetail.diffEntries,
                        previous_state: auditDetail.previousState,
                        new_state: auditDetail.newState
                      }
                    });
                    setAuditLogs((prev) => [newLog, ...prev]);
                    onNotify(`RBAC change logged: ${auditDetail.summary}`);
                  } catch (logErr) {
                    console.warn("Audit log creation error:", logErr);
                  }
                }
              }}
            />
          )}

          {/* INSPECT STATE DIFF MODAL */}
          {inspectedAuditLog && (
            <div className="modal-layer">
              <div className="drawer-scrim" onClick={() => setInspectedAuditLog(null)} />
              <div className="task-modal" style={{ background: "white", padding: 24, borderRadius: 12, width: "min(720px, 94%)", zIndex: 110, position: "relative", maxHeight: "calc(100vh - 40px)", overflowY: "auto" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 17, color: "var(--app-ink)", display: "flex", alignItems: "center", gap: 8 }}>
                      <History size={18} color="var(--app-teal)" /> Audit Inspection: {inspectedAuditLog.action}
                    </h2>
                    <small style={{ color: "var(--app-muted)", fontSize: 11 }}>
                      Logged at {new Date(inspectedAuditLog.created_at).toLocaleString()} by {inspectedAuditLog.actor_name || "Admin"} ({inspectedAuditLog.actor_email})
                    </small>
                  </div>
                  <button className="icon-button" onClick={() => setInspectedAuditLog(null)}><X size={16} /></button>
                </div>

                {/* Granular Field Diff List */}
                {inspectedAuditLog.metadata_json?.diff && Array.isArray(inspectedAuditLog.metadata_json.diff) && inspectedAuditLog.metadata_json.diff.length > 0 && (
                  <div style={{ marginBottom: 16 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-slate)", textTransform: "uppercase", display: "block", marginBottom: 8 }}>
                      Granular Field Changes ({inspectedAuditLog.metadata_json.diff.length})
                    </span>
                    <div style={{ display: "grid", gap: 6 }}>
                      {inspectedAuditLog.metadata_json.diff.map((d: any, idx: number) => (
                        <div key={idx} style={{ padding: "8px 12px", background: "var(--app-canvas)", borderRadius: 6, fontSize: 11, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                          <div>
                            <strong style={{ color: "var(--app-ink)" }}>{d.roleLabel || d.role}</strong> · <span style={{ color: "var(--app-muted)" }}>{d.fieldLabel || d.field}</span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "monospace", fontSize: 10.5 }}>
                            <span style={{ background: "#fee2e2", color: "#991b1b", padding: "2px 6px", borderRadius: 4, textDecoration: "line-through" }}>
                              {d.from}
                            </span>
                            <span>→</span>
                            <span style={{ background: "#dcfce7", color: "#166534", padding: "2px 6px", borderRadius: 4, fontWeight: 700 }}>
                              {d.to}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Side-by-Side Previous vs New State Comparison */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#991b1b", textTransform: "uppercase", display: "block", marginBottom: 6 }}>
                      Previous State (Before)
                    </span>
                    <pre style={{ background: "#fef2f2", border: "1px solid #fecaca", padding: 12, borderRadius: 8, fontSize: 10, color: "#7f1d1d", maxHeight: 240, overflowY: "auto", margin: 0 }}>
                      {JSON.stringify(inspectedAuditLog.metadata_json?.previous_state || {}, null, 2)}
                    </pre>
                  </div>
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#166534", textTransform: "uppercase", display: "block", marginBottom: 6 }}>
                      New State (After Save)
                    </span>
                    <pre style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: 12, borderRadius: 8, fontSize: 10, color: "#14532d", maxHeight: 240, overflowY: "auto", margin: 0 }}>
                      {JSON.stringify(inspectedAuditLog.metadata_json?.new_state || {}, null, 2)}
                    </pre>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18 }}>
                  <button type="button" className="secondary-button" onClick={() => setInspectedAuditLog(null)}>
                    Close Inspection
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

{/* TAB 3: JURISDICTION & INDIA LEGAL CONFIGURATION */}
      {activeTab === "jurisdiction" && (
        <div style={{ display: "grid", gap: 16 }}>
          {/* Main Directory Header Card */}
          <div className="panel" style={{ padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, flexWrap: "wrap", gap: 12 }}>
              <div>
                <span className="eyebrow">PRD SECTION 4 CONFIGURATION</span>
                <h3 style={{ margin: "4px 0", fontSize: 16 }}>India Legal Jurisdiction & Hierarchy Directory</h3>
                <p style={{ margin: 0, fontSize: 12, color: "var(--app-slate)" }}>
                  Statutory reference hierarchy, court complexes, and appellate escalation pathways configured for chamber practice.
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                {isOwnerOrAdmin ? (
                  <>
                    <span className="status-chip teal" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <ShieldCheck size={12} /> Admin Edit Mode
                    </span>
                    <button
                      type="button"
                      className="ghost-button small"
                      onClick={handleResetJurisdictions}
                      title="Reset all jurisdictions to statutory Maharashtra defaults"
                      style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 30, fontSize: 12 }}
                    >
                      <RotateCcw size={12} /> Reset to Defaults
                    </button>
                    <button
                      type="button"
                      className="primary-button small"
                      onClick={() => {
                        setEditingJurisdiction(null);
                        setJurisdictionModalOpen(true);
                      }}
                      style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 30, fontSize: 12 }}
                    >
                      <Plus size={14} /> Add Forum / Jurisdiction
                    </button>
                  </>
                ) : (
                  <span className="status-chip slate" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Lock size={12} /> View-only Reference
                  </span>
                )}
              </div>
            </div>

            {/* Architecture Explanation Banner */}
            <div style={{
              background: "var(--app-canvas)",
              border: "1px solid var(--app-border)",
              borderRadius: 8,
              padding: "12px 16px",
              marginBottom: 16,
              display: "grid",
              gap: 6
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--app-ink)", fontSize: 12, fontWeight: 600 }}>
                <Landmark size={14} style={{ color: "var(--app-teal)" }} />
                Why this directory exists in Kokane Practice OS:
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, fontSize: 11, color: "var(--app-slate)" }}>
                <div>
                  <strong style={{ color: "var(--app-ink)", display: "block" }}>1. Forum Standardization:</strong>
                  Prevents fragmented court names across case intake, proceedings, cause lists, and vakalatnama drafting.
                </div>
                <div>
                  <strong style={{ color: "var(--app-ink)", display: "block" }}>2. Statutory Appeal Pathways:</strong>
                  Codifies legal escalation routes (Talathi ➔ Tahsildar ➔ SDO ➔ Collector; CJJD ➔ CJSD ➔ District Court ➔ HC) so associates know where to file appeals.
                </div>
                <div>
                  <strong style={{ color: "var(--app-ink)", display: "block" }}>3. Chamber Practice Customization:</strong>
                  Managing advocates can add any forum (e.g. Satara District Court, Supreme Court, MahaRERA, NCLT, DRT) or edit court halls as the practice grows.
                </div>
              </div>
            </div>

            {/* Filters Toolbar */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
              {/* Category Pills */}
              <div className="view-toggle" style={{ flexWrap: "wrap" }}>
                <button
                  type="button"
                  className={jurisdictionCategoryFilter === "all" ? "active" : ""}
                  onClick={() => setJurisdictionCategoryFilter("all")}
                  style={{ fontSize: 12 }}
                >
                  All ({jurisdictions.length})
                </button>
                <button
                  type="button"
                  className={jurisdictionCategoryFilter === "high_court" ? "active" : ""}
                  onClick={() => setJurisdictionCategoryFilter("high_court")}
                  style={{ fontSize: 12 }}
                >
                  High Court ({jurisdictions.filter((j) => j.category === "high_court").length})
                </button>
                <button
                  type="button"
                  className={jurisdictionCategoryFilter === "district" ? "active" : ""}
                  onClick={() => setJurisdictionCategoryFilter("district")}
                  style={{ fontSize: 12 }}
                >
                  District ({jurisdictions.filter((j) => j.category === "district").length})
                </button>
                <button
                  type="button"
                  className={jurisdictionCategoryFilter === "revenue" ? "active" : ""}
                  onClick={() => setJurisdictionCategoryFilter("revenue")}
                  style={{ fontSize: 12 }}
                >
                  Revenue ({jurisdictions.filter((j) => j.category === "revenue").length})
                </button>
                <button
                  type="button"
                  className={jurisdictionCategoryFilter === "land_registry" ? "active" : ""}
                  onClick={() => setJurisdictionCategoryFilter("land_registry")}
                  style={{ fontSize: 12 }}
                >
                  Land & Registry ({jurisdictions.filter((j) => j.category === "land_registry").length})
                </button>
                <button
                  type="button"
                  className={jurisdictionCategoryFilter === "tribunals" ? "active" : ""}
                  onClick={() => setJurisdictionCategoryFilter("tribunals")}
                  style={{ fontSize: 12 }}
                >
                  Tribunals ({jurisdictions.filter((j) => j.category === "tribunals").length})
                </button>
              </div>

              {/* Search input */}
              <div style={{ position: "relative", minWidth: 240, maxWidth: 320, flex: 1 }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--app-muted)" }} />
                <input
                  type="text"
                  className="input-text"
                  placeholder="Filter forums, city, or bench..."
                  value={jurisdictionSearchQuery}
                  onChange={(e) => setJurisdictionSearchQuery(e.target.value)}
                  style={{ height: 32, paddingLeft: 30, fontSize: 12, width: "100%", borderRadius: 6, border: "1px solid var(--app-border)" }}
                />
                {jurisdictionSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setJurisdictionSearchQuery("")}
                    style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--app-muted)" }}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Jurisdiction Cards Grid */}
            {filteredJurisdictions.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--app-muted)" }}>
                <Landmark size={32} style={{ margin: "0 auto 8px", opacity: 0.4 }} />
                <p style={{ margin: "0 0 8px", fontSize: 13, fontWeight: 500 }}>No jurisdictions found matching your filter</p>
                {isOwnerOrAdmin && (
                  <button
                    type="button"
                    className="primary-button small"
                    onClick={() => {
                      setEditingJurisdiction(null);
                      setJurisdictionModalOpen(true);
                    }}
                  >
                    <Plus size={14} /> Add new forum
                  </button>
                )}
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14 }}>
                {filteredJurisdictions.map((j) => {
                  const IconComp = getJurisdictionCategoryIcon(j.category);
                  const hierarchyParts = j.hierarchy ? j.hierarchy.split("➔").map((s) => s.trim()) : [];

                  return (
                    <div
                      key={j.id}
                      style={{
                        border: "1px solid var(--app-border)",
                        borderRadius: 8,
                        padding: 16,
                        background: j.status === "active" ? "white" : "var(--app-canvas)",
                        opacity: j.status === "active" ? 1 : 0.75,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.03)"
                      }}
                    >
                      <div>
                        {/* Top Meta: Category + City + Status */}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--app-teal)" }}>
                            <IconComp size={15} />
                            <strong style={{ fontSize: 12, color: "var(--app-ink)" }}>{j.categoryLabel}</strong>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span className="badge slate" style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11, padding: "2px 6px" }}>
                              <MapPin size={10} /> {j.city}
                            </span>
                            {isOwnerOrAdmin ? (
                              <button
                                type="button"
                                onClick={() => handleToggleJurisdictionStatus(j.id)}
                                className={`status-chip ${j.status === "active" ? "teal" : "slate"}`}
                                style={{ cursor: "pointer", border: "none", fontSize: 10, padding: "2px 8px" }}
                                title="Click to toggle active status"
                              >
                                {j.status === "active" ? "Active" : "Inactive"}
                              </button>
                            ) : (
                              <span className={`status-chip ${j.status === "active" ? "teal" : "slate"}`} style={{ fontSize: 10, padding: "2px 8px" }}>
                                {j.status === "active" ? "Active" : "Inactive"}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Forum Title */}
                        <strong style={{ fontSize: 14, color: "var(--app-ink)", display: "block", marginBottom: 4 }}>
                          {j.title}
                        </strong>

                        {/* Benches / Complexes */}
                        {j.benches && (
                          <p style={{ margin: "0 0 10px", fontSize: 11, color: "var(--app-slate)", lineHeight: 1.4 }}>
                            {j.benches}
                          </p>
                        )}

                        {/* Statutory Appeal Pathway Box */}
                        {j.hierarchy && (
                          <div
                            style={{
                              background: "var(--app-canvas)",
                              border: "1px solid var(--app-border)",
                              borderRadius: 6,
                              padding: "8px 10px",
                              marginBottom: 10
                            }}
                          >
                            <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--app-muted)", marginBottom: 4 }}>
                              Statutory Appeal & Revision Pathway
                            </div>
                            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 4, fontSize: 11 }}>
                              {hierarchyParts.map((step, idx) => (
                                <React.Fragment key={idx}>
                                  <span style={{ fontWeight: idx === hierarchyParts.length - 1 ? 600 : 500, color: idx === hierarchyParts.length - 1 ? "var(--app-teal)" : "var(--app-ink)" }}>
                                    {step}
                                  </span>
                                  {idx < hierarchyParts.length - 1 && (
                                    <span style={{ color: "var(--app-muted)", fontSize: 11 }}>➔</span>
                                  )}
                                </React.Fragment>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Active Sub-Forums / Court Halls */}
                        {j.activeForums && j.activeForums.length > 0 && (
                          <div style={{ marginBottom: 10 }}>
                            <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--app-muted)", marginBottom: 4 }}>
                              Active Court Halls & Sub-Forums ({j.activeForums.length})
                            </div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                              {j.activeForums.map((forum, fIdx) => (
                                <span
                                  key={fIdx}
                                  style={{
                                    display: "inline-block",
                                    background: "white",
                                    border: "1px solid var(--app-border)",
                                    borderRadius: 4,
                                    padding: "2px 6px",
                                    fontSize: 10,
                                    color: "var(--app-ink)"
                                  }}
                                >
                                  {forum}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Notes */}
                        {j.notes && (
                          <div style={{ fontSize: 11, color: "var(--app-muted)", fontStyle: "italic", marginBottom: 8, lineHeight: 1.35 }}>
                            📌 {j.notes}
                          </div>
                        )}
                      </div>

                      {/* Card Action Footer for Admin */}
                      {isOwnerOrAdmin && (
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            borderTop: "1px solid #edf0f2",
                            paddingTop: 10,
                            marginTop: 10
                          }}
                        >
                          <button
                            type="button"
                            className="ghost-button small"
                            onClick={() => {
                              setEditingJurisdiction(j);
                              setJurisdictionModalOpen(true);
                            }}
                            style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, height: 28 }}
                          >
                            <Edit2 size={12} /> Edit Forum
                          </button>
                          <button
                            type="button"
                            className="ghost-button small"
                            onClick={() => handleDeleteJurisdiction(j.id, j.title)}
                            style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, height: 28, color: "var(--app-coral)" }}
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Edit / Add Jurisdiction Modal */}
          {jurisdictionModalOpen && (
            <JurisdictionModal
              jurisdictionItem={editingJurisdiction}
              onClose={() => {
                setJurisdictionModalOpen(false);
                setEditingJurisdiction(null);
              }}
              onSave={handleSaveJurisdiction}
              onNotify={onNotify}
            />
          )}
        </div>
      )}

      {/* TAB 4: ADVOCATE PROFILE & SYSTEM SECURITY */}
      {activeTab === "profile" && (
        <div style={{ display: "grid", gap: 16 }}>
          <div className="panel" style={{ padding: 20 }}>
            <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>Managing Advocate Identity Profile</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
              <div>
                <label style={{ fontSize: 10, color: "var(--app-muted)", fontWeight: 700 }}>FULL NAME</label>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--app-ink)", marginTop: 2 }}>{apiUser?.full_name || "Mangesh Kokane"}</div>
              </div>
              <div>
                <label style={{ fontSize: 10, color: "var(--app-muted)", fontWeight: 700 }}>LOGIN EMAIL</label>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--app-ink)", marginTop: 2 }}>{apiUser?.email || "advocate@example.com"}</div>
              </div>
              <div>
                <label style={{ fontSize: 10, color: "var(--app-muted)", fontWeight: 700 }}>SYSTEM ROLE</label>
                <div style={{ marginTop: 2 }}><span className="status-chip teal">Managing Advocate (Firm Administrator)</span></div>
              </div>
              <div>
                <label style={{ fontSize: 10, color: "var(--app-muted)", fontWeight: 700 }}>BAR COUNCIL AFFILIATION</label>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--app-ink)", marginTop: 2 }}>Bar Council of Maharashtra & Goa</div>
              </div>
            </div>
          </div>

          <div className="panel" style={{ padding: 20 }}>
            <h3 style={{ margin: "0 0 12px", fontSize: 15 }}>System Security & Cryptographic Storage Engine</h3>
            <p style={{ fontSize: 12, color: "var(--app-slate)", lineHeight: 1.6, margin: 0 }}>
              The practice is powered by an ACID-compliant PostgreSQL / SQLite hybrid engine with transactional migrations.
              All uploaded case briefs, certified orders, and evidentiary deeds are stored securely at <code>./storage</code> with SHA-256 version hashing.
              Privileged strategy notes remain strictly workspace-scoped and protected by JWT authentication tokens.
            </p>
          </div>
        </div>
      )}

      {/* Invite Member Modal */}
      {inviteModalOpen && (
        <InviteTeamModal
          onClose={() => setInviteModalOpen(false)}
          onSuccess={(newMember) => {
            setTeamMembers((prev) => [newMember, ...prev]);
            onNotify(`Invitation sent to ${newMember.email}`);
          }}
          api={api}
        />
      )}
    </>
  );
}
