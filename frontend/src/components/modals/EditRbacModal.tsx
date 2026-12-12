import React, { useMemo, useState } from "react";
import { Check, Info, Lock, ShieldCheck, X } from "lucide-react";
import type { RbacMatrixItem, RbacRoleKey, RbacRolePermission, RbacYesNo } from "../../types";
import { getModuleIcon } from "../../constants/rbacDefaults";

export interface RbacDiffEntry {
  role: string;
  roleLabel: string;
  field: string;
  fieldLabel: string;
  from: string;
  to: string;
}

export interface RbacAuditDetail {
  diffEntries: RbacDiffEntry[];
  previousState: RbacMatrixItem["permissions"];
  newState: RbacMatrixItem["permissions"];
  summary: string;
}

type RoleKey = RbacRoleKey;

export function EditRbacModal({
  moduleItem,
  onClose,
  onSave,
  onNotify
}: {
  moduleItem: RbacMatrixItem;
  onClose: () => void;
  onSave: (updatedItem: RbacMatrixItem, auditDetail?: RbacAuditDetail) => void;
  onNotify: (msg: string) => void;
}) {
  const [activeRoleKey, setActiveRoleKey] = useState<RoleKey>("senior_associate");

  const [currentPermissions, setCurrentPermissions] = useState<RbacMatrixItem["permissions"]>(() => {
    const raw = JSON.parse(JSON.stringify(moduleItem.permissions));
    const baseAssociate = raw.associate || raw.senior_associate;
    return {
      managing_advocate: raw.managing_advocate || { create: "Yes", read: "Yes", update: "Yes", delete: "Yes" },
      senior_associate: raw.senior_associate || baseAssociate || { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      junior_associate: raw.junior_associate || baseAssociate || { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      paralegal: raw.paralegal || { create: "No", read: "Yes", update: "No", delete: "No" },
      accounts: raw.accounts || { create: "No", read: "No", update: "No", delete: "No" },
      associate: raw.senior_associate || baseAssociate || { create: "Yes", read: "Yes", update: "Yes", delete: "No" }
    };
  });

  const roleLabelMap: Record<RoleKey, string> = {
    managing_advocate: "Managing Advocate (Admin)",
    senior_associate: "Senior Associate",
    junior_associate: "Junior Associate",
    paralegal: "Court / Revenue Clerk",
    accounts: "Office & Accounts Staff"
  };

  const getPermVal = (role: RoleKey, field: "create" | "read" | "update" | "delete"): RbacYesNo => {
    const perm = currentPermissions[role] as any;
    if (!perm) return "No";
    if (field === "read") {
      const v = perm.read !== undefined ? perm.read : perm.view;
      return v === "No" || v === "Restricted" || v === "Restricted (None)" ? "No" : "Yes";
    }
    if (field === "create") {
      const v = perm.create;
      return v === "No" || v === "No access" ? "No" : "Yes";
    }
    if (field === "update") {
      const v = perm.update !== undefined ? perm.update : perm.edit;
      return v === "No" || v === "No access" ? "No" : "Yes";
    }
    if (field === "delete") {
      const v = perm.delete !== undefined ? perm.delete : perm.del;
      return v === "No" ? "No" : "Yes";
    }
    return "No";
  };

  const handleUpdateCrud = (field: "create" | "read" | "update" | "delete", val: RbacYesNo) => {
    setCurrentPermissions((prev) => {
      const existing = (prev[activeRoleKey] || {}) as any;
      const updatedPerm: RbacRolePermission = {
        ...existing,
        [field]: val,
        view: field === "read" ? (val === "Yes" ? "Permitted" : "No access") : existing.view,
        create: field === "create" ? val : existing.create,
        update: field === "update" ? val : existing.update,
        edit: field === "update" ? (val === "Yes" ? "Permitted" : "No access") : existing.edit,
        delete: field === "delete" ? val : existing.delete,
        del: field === "delete" ? val : existing.del
      };

      const next = {
        ...prev,
        [activeRoleKey]: updatedPerm
      };

      // Keep legacy associate in sync with senior_associate
      if (activeRoleKey === "senior_associate") {
        next.associate = updatedPerm;
      }

      return next;
    });
  };

  const applyPreset = (preset: "full" | "read_write" | "read_only" | "no_access") => {
    let c: RbacYesNo = "No";
    let r: RbacYesNo = "No";
    let u: RbacYesNo = "No";
    let d: RbacYesNo = "No";

    if (preset === "full") {
      c = "Yes"; r = "Yes"; u = "Yes"; d = "Yes";
    } else if (preset === "read_write") {
      c = "Yes"; r = "Yes"; u = "Yes"; d = "No";
    } else if (preset === "read_only") {
      c = "No"; r = "Yes"; u = "No"; d = "No";
    } else if (preset === "no_access") {
      c = "No"; r = "No"; u = "No"; d = "No";
    }

    setCurrentPermissions((prev) => {
      const updatedPerm: RbacRolePermission = {
        create: c,
        read: r,
        update: u,
        delete: d,
        view: r === "Yes" ? "Permitted" : "No access",
        edit: u === "Yes" ? "Permitted" : "No access",
        del: d,
        approve: u === "Yes" ? "Supervised review" : "No approval"
      };

      const next = {
        ...prev,
        [activeRoleKey]: updatedPerm
      };
      if (activeRoleKey === "senior_associate") {
        next.associate = updatedPerm;
      }
      return next;
    });

    onNotify(`Applied preset "${preset.replace("_", " ")}" for ${roleLabelMap[activeRoleKey]}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const diffEntries: RbacDiffEntry[] = [];
    const roles: RoleKey[] = ["managing_advocate", "senior_associate", "junior_associate"];
    const crudFields: ("create" | "read" | "update" | "delete")[] = ["create", "read", "update", "delete"];
    const crudLabels: Record<string, string> = {
      create: "Create",
      read: "Read / View",
      update: "Update",
      delete: "Delete"
    };

    roles.forEach((r) => {
      crudFields.forEach((f) => {
        const prevObj = (moduleItem.permissions as any)[r];
        const prevVal = prevObj ? (prevObj[f] !== undefined ? prevObj[f] : (f === "read" ? prevObj.view : f === "update" ? prevObj.edit : f === "delete" ? prevObj.del : prevObj.create)) : "";
        const nextVal = (currentPermissions as any)[r]?.[f] || "";
        if (prevVal !== nextVal) {
          diffEntries.push({
            role: r,
            roleLabel: roleLabelMap[r],
            field: f,
            fieldLabel: crudLabels[f] || f,
            from: String(prevVal),
            to: String(nextVal)
          });
        }
      });
    });

    const summary = diffEntries.length > 0
      ? `Updated ${diffEntries.length} CRUD permission${diffEntries.length > 1 ? "s" : ""} on "${moduleItem.module}"`
      : `Re-saved RBAC policy for "${moduleItem.module}"`;

    const updated: RbacMatrixItem = {
      ...moduleItem,
      permissions: currentPermissions
    };

    onSave(updated, {
      diffEntries,
      previousState: moduleItem.permissions,
      newState: currentPermissions,
      summary
    });

    onClose();
    onNotify(`Saved RBAC policy for "${moduleItem.module}"`);
  };

  const IconComp = getModuleIcon(moduleItem.id);
  const isManagingAdvocate = activeRoleKey === "managing_advocate";

  const curC = getPermVal(activeRoleKey, "create");
  const curR = getPermVal(activeRoleKey, "read");
  const curU = getPermVal(activeRoleKey, "update");
  const curD = getPermVal(activeRoleKey, "delete");

  return (
    <div className="modal-layer">
      <div className="drawer-scrim" onClick={onClose} />
      <div
        className="task-modal"
        style={{
          background: "white",
          padding: 24,
          borderRadius: 12,
          width: "min(620px, 94%)",
          zIndex: 100,
          position: "relative",
          maxHeight: "calc(100vh - 40px)",
          overflowY: "auto",
          boxShadow: "0 20px 40px rgba(15, 23, 42, 0.2)"
        }}
      >
        {/* HEADER */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, color: "var(--app-ink)", display: "flex", alignItems: "center", gap: 8 }}>
              <IconComp size={18} style={{ color: "var(--app-teal)" }} /> Configure Access: {moduleItem.module}
            </h2>
            <small style={{ color: "var(--app-muted)", fontSize: 11 }}>
              Configure simple Create, Read, Update, and Delete permissions per role. Hidden sections are route-protected.
            </small>
          </div>
          <button className="icon-button" onClick={onClose}><X size={16} /></button>
        </div>

        {/* ROLE SELECTOR TABS */}
        <div style={{ display: "flex", gap: 6, marginBottom: 14, borderBottom: "1px solid var(--app-border)", paddingBottom: 10, flexWrap: "wrap" }}>
          {(["managing_advocate", "senior_associate", "junior_associate"] as const).map((rKey) => (
            <button
              key={rKey}
              type="button"
              className={`sub-tab-btn ${activeRoleKey === rKey ? "active" : ""}`}
              onClick={() => setActiveRoleKey(rKey)}
              style={{
                padding: "6px 12px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 600,
                border: "1px solid",
                borderColor: activeRoleKey === rKey ? "var(--app-teal)" : "var(--app-border)",
                background: activeRoleKey === rKey ? "var(--app-teal-soft)" : "white",
                color: activeRoleKey === rKey ? "var(--app-teal)" : "var(--app-slate)",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 5
              }}
            >
              {rKey === "managing_advocate" && <Lock size={11} />}
              {roleLabelMap[rKey]}
            </button>
          ))}
        </div>

        {isManagingAdvocate && (
          <div style={{ fontSize: 11, color: "#1e3a8a", background: "#eff6ff", border: "1px solid #bfdbfe", padding: "8px 12px", borderRadius: 6, marginBottom: 14, display: "flex", alignItems: "center", gap: 6 }}>
            <Info size={14} style={{ flexShrink: 0 }} />
            <span>
              Managing Advocate is the chamber principal with full firm-wide access and statutory authority across all modules.
            </span>
          </div>
        )}

        {/* QUICK PRESETS */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: "var(--app-slate)", textTransform: "uppercase" }}>Quick Presets:</span>
          <button type="button" className="upload-preset-chip" onClick={() => applyPreset("full")}>Full Access (All Yes)</button>
          <button type="button" className="upload-preset-chip" onClick={() => applyPreset("read_write")}>Read & Write (Create, Read, Update)</button>
          <button type="button" className="upload-preset-chip" onClick={() => applyPreset("read_only")}>Read Only (Read: Yes)</button>
          <button type="button" className="upload-preset-chip" onClick={() => applyPreset("no_access")}>No Access (Hide Section)</button>
        </div>

        {/* CRUD YES / NO DROPDOWNS FORM */}
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            {/* CREATE */}
            <div style={{ padding: 12, border: "1px solid var(--app-border)", borderRadius: 8, background: "#fcfdfe" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>
                  Create Rights
                </span>
                <span className={`status-chip ${curC === "Yes" ? "teal" : "slate"}`} style={{ fontSize: 9 }}>
                  {curC === "Yes" ? "Allowed" : "Blocked"}
                </span>
              </div>
              <select
                className="input-field"
                value={curC}
                disabled={isManagingAdvocate}
                onChange={(e) => handleUpdateCrud("create", e.target.value as RbacYesNo)}
                style={{ width: "100%", fontSize: 12, padding: "7px 10px", borderRadius: 6, background: "white" }}
              >
                <option value="Yes">Yes — Can create new records / entries</option>
                <option value="No">No — Cannot create records</option>
              </select>
            </div>

            {/* READ / VIEW */}
            <div style={{ padding: 12, border: "1px solid var(--app-border)", borderRadius: 8, background: curR === "No" ? "#fff5f5" : "#fcfdfe" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: curR === "No" ? "#dc2626" : "var(--app-ink)" }}>
                  Read / View Rights
                </span>
                <span className={`status-chip ${curR === "Yes" ? "teal" : "coral"}`} style={{ fontSize: 9 }}>
                  {curR === "Yes" ? "Visible" : "Hidden"}
                </span>
              </div>
              <select
                className="input-field"
                value={curR}
                disabled={isManagingAdvocate}
                onChange={(e) => handleUpdateCrud("read", e.target.value as RbacYesNo)}
                style={{ width: "100%", fontSize: 12, padding: "7px 10px", borderRadius: 6, background: "white" }}
              >
                <option value="Yes">Yes — Section visible in sidebar & accessible</option>
                <option value="No">No — Section hidden & route protected</option>
              </select>
            </div>

            {/* UPDATE / EDIT */}
            <div style={{ padding: 12, border: "1px solid var(--app-border)", borderRadius: 8, background: "#fcfdfe" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>
                  Update / Edit Rights
                </span>
                <span className={`status-chip ${curU === "Yes" ? "teal" : "slate"}`} style={{ fontSize: 9 }}>
                  {curU === "Yes" ? "Allowed" : "Blocked"}
                </span>
              </div>
              <select
                className="input-field"
                value={curU}
                disabled={isManagingAdvocate}
                onChange={(e) => handleUpdateCrud("update", e.target.value as RbacYesNo)}
                style={{ width: "100%", fontSize: 12, padding: "7px 10px", borderRadius: 6, background: "white" }}
              >
                <option value="Yes">Yes — Can edit and update existing records</option>
                <option value="No">No — Read-only / cannot modify records</option>
              </select>
            </div>

            {/* DELETE */}
            <div style={{ padding: 12, border: "1px solid var(--app-border)", borderRadius: 8, background: "#fcfdfe" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--app-ink)" }}>
                  Delete Rights
                </span>
                <span className={`status-chip ${curD === "Yes" ? "teal" : "slate"}`} style={{ fontSize: 9 }}>
                  {curD === "Yes" ? "Authorized" : "Blocked"}
                </span>
              </div>
              <select
                className="input-field"
                value={curD}
                disabled={isManagingAdvocate}
                onChange={(e) => handleUpdateCrud("delete", e.target.value as RbacYesNo)}
                style={{ width: "100%", fontSize: 12, padding: "7px 10px", borderRadius: 6, background: "white" }}
              >
                <option value="Yes">Yes — Authorized to delete records</option>
                <option value="No">No — Blocked from deleting records</option>
              </select>
            </div>
          </div>

          {/* VISIBILITY & ROUTE PROTECTION BANNER */}
          <div style={{ fontSize: 11, color: "var(--app-slate)", background: "#f8fafc", border: "1px solid #e2e8f0", padding: "10px 12px", borderRadius: 6, display: "flex", alignItems: "flex-start", gap: 8 }}>
            <ShieldCheck size={16} style={{ color: "var(--app-teal)", flexShrink: 0, marginTop: 1 }} />
            <span>
              <strong>Sidebar Visibility & Route Protection:</strong> Setting <strong>Read: No</strong> immediately hides the "{moduleItem.module}" section from the navigation sidebar for {roleLabelMap[activeRoleKey]}. If navigated to directly, the route guard blocks unauthorized access.
            </span>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Check size={14} /> Save & Log RBAC Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
