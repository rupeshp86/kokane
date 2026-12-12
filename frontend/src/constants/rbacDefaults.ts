import {
  BarChart3,
  BriefcaseBusiness,
  CheckSquare,
  CircleDollarSign,
  FileText,
  Gavel,
  MessageSquare,
  Shield
} from "lucide-react";
import type { RbacMatrixItem, RbacRoleKey, RbacRolePermission, RbacYesNo } from "../types";

export const DEFAULT_RBAC_MATRIX: RbacMatrixItem[] = [
  {
    id: "matters",
    module: "Legal Matters & Client Register",
    description: "Case assignments, client profiles, property registry, and judicial tracking",
    permissions: {
      managing_advocate: { create: "Yes", read: "Yes", update: "Yes", delete: "Yes" },
      senior_associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      junior_associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      paralegal: { create: "No", read: "Yes", update: "No", delete: "No" },
      accounts: { create: "No", read: "Yes", update: "No", delete: "No" },
      associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" }
    }
  },
  {
    id: "hearings",
    module: "Court Hearings & Cause Lists",
    description: "Daily board schedules, bench assignments, and court outcomes",
    permissions: {
      managing_advocate: { create: "Yes", read: "Yes", update: "Yes", delete: "Yes" },
      senior_associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      junior_associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      paralegal: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      accounts: { create: "No", read: "Yes", update: "No", delete: "No" },
      associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" }
    }
  },
  {
    id: "tasks",
    module: "Tasks & Chamber Workflows",
    description: "Drafting deadlines, court filings, procedural follow-ups, and reminders",
    permissions: {
      managing_advocate: { create: "Yes", read: "Yes", update: "Yes", delete: "Yes" },
      senior_associate: { create: "Yes", read: "Yes", update: "Yes", delete: "Yes" },
      junior_associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      paralegal: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      accounts: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" }
    }
  },
  {
    id: "documents",
    module: "Documents & Case Vault",
    description: "Case deeds, certified orders, standard court formats, and evidence attachments",
    permissions: {
      managing_advocate: { create: "Yes", read: "Yes", update: "Yes", delete: "Yes" },
      senior_associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      junior_associate: { create: "Yes", read: "Yes", update: "No", delete: "No" },
      paralegal: { create: "Yes", read: "Yes", update: "No", delete: "No" },
      accounts: { create: "No", read: "No", update: "No", delete: "No" },
      associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" }
    }
  },
  {
    id: "discussions",
    module: "Privileged Legal Strategy & Analysis",
    description: "Confidential case notes, trial tactics, witness strategy, and client advisory",
    permissions: {
      managing_advocate: { create: "Yes", read: "Yes", update: "Yes", delete: "Yes" },
      senior_associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      junior_associate: { create: "Yes", read: "Yes", update: "No", delete: "No" },
      paralegal: { create: "No", read: "No", update: "No", delete: "No" },
      accounts: { create: "No", read: "No", update: "No", delete: "No" },
      associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" }
    }
  },
  {
    id: "finance",
    module: "Finance, Invoices & Disbursements",
    description: "Client fee retainers, advance billings, court expense claims, and practice ledgers",
    permissions: {
      managing_advocate: { create: "Yes", read: "Yes", update: "Yes", delete: "Yes" },
      senior_associate: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      junior_associate: { create: "No", read: "No", update: "No", delete: "No" },
      paralegal: { create: "No", read: "No", update: "No", delete: "No" },
      accounts: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      associate: { create: "No", read: "No", update: "No", delete: "No" }
    }
  },
  {
    id: "reports",
    module: "Chamber Analytics & Reports",
    description: "Disposal metrics, court forum workload, financial realization, and chamber growth",
    permissions: {
      managing_advocate: { create: "Yes", read: "Yes", update: "Yes", delete: "Yes" },
      senior_associate: { create: "No", read: "Yes", update: "No", delete: "No" },
      junior_associate: { create: "No", read: "No", update: "No", delete: "No" },
      paralegal: { create: "No", read: "No", update: "No", delete: "No" },
      accounts: { create: "Yes", read: "Yes", update: "Yes", delete: "No" },
      associate: { create: "No", read: "No", update: "No", delete: "No" }
    }
  },
  {
    id: "administration",
    module: "Workspace Administration & Security",
    description: "Member onboarding, role assignments, security audit trail, and RBAC matrix policy",
    permissions: {
      managing_advocate: { create: "Yes", read: "Yes", update: "Yes", delete: "Yes" },
      senior_associate: { create: "No", read: "No", update: "No", delete: "No" },
      junior_associate: { create: "No", read: "No", update: "No", delete: "No" },
      paralegal: { create: "No", read: "No", update: "No", delete: "No" },
      accounts: { create: "No", read: "No", update: "No", delete: "No" },
      associate: { create: "No", read: "No", update: "No", delete: "No" }
    }
  }
];

export const getModuleIcon = (id: string) => {
  switch (id) {
    case "matters": return BriefcaseBusiness;
    case "hearings": return Gavel;
    case "tasks": return CheckSquare;
    case "documents": return FileText;
    case "discussions": return MessageSquare;
    case "finance": return CircleDollarSign;
    case "reports": return BarChart3;
    case "administration": return Shield;
    default: return Shield;
  }
};

export const NAV_TO_RBAC_MODULE: Record<string, string> = {
  overview: "overview",
  "my-day": "tasks",
  calendar: "hearings",
  tasks: "tasks",
  clients: "matters",
  matters: "matters",
  proceedings: "hearings",
  properties: "matters",
  documents: "documents",
  "standard-formats": "documents",
  discussions: "discussions",
  finance: "finance",
  reports: "reports",
  administration: "administration"
};

const toYesNo = (val: any, fallback: RbacYesNo = "No"): RbacYesNo => {
  if (val === "Yes" || val === "Full" || val === true) return "Yes";
  if (val === "No" || val === "Restricted" || val === "Restricted (None)" || val === false) return "No";
  if (typeof val === "string") {
    const s = val.toLowerCase();
    if (s.includes("no") || s.includes("restricted") || s.includes("none")) return "No";
    if (s.includes("yes") || s.includes("full") || s.includes("assigned") || s.includes("firm")) return "Yes";
  }
  return fallback;
};

export const normalizeRolePermission = (p: any, roleKey: string): RbacRolePermission => {
  if (!p) {
    const isAdmin = roleKey === "managing_advocate";
    return {
      create: isAdmin ? "Yes" : "No",
      read: isAdmin ? "Yes" : "No",
      update: isAdmin ? "Yes" : "No",
      delete: isAdmin ? "Yes" : "No"
    };
  }

  const create = toYesNo(p.create, roleKey === "managing_advocate" ? "Yes" : "No");
  const read = toYesNo(p.read !== undefined ? p.read : p.view, roleKey === "managing_advocate" ? "Yes" : "No");
  const update = toYesNo(p.update !== undefined ? p.update : p.edit, roleKey === "managing_advocate" ? "Yes" : "No");
  const del = toYesNo(p.delete !== undefined ? p.delete : p.del, roleKey === "managing_advocate" ? "Yes" : "No");

  return {
    create,
    read,
    update,
    delete: del,
    view: p.view || (read === "Yes" ? "Permitted" : "No access"),
    edit: p.edit || (update === "Yes" ? "Permitted" : "No access"),
    del: p.del || del,
    approve: p.approve || (update === "Yes" ? "Supervised review" : "No approval")
  };
};

export const normalizeRbacMatrix = (items: any[]): RbacMatrixItem[] => {
  if (!Array.isArray(items) || items.length === 0) {
    return DEFAULT_RBAC_MATRIX;
  }

  return DEFAULT_RBAC_MATRIX.map((defItem) => {
    const found = items.find((it) => it.id === defItem.id);
    if (!found || !found.permissions) {
      return defItem;
    }

    const perms = found.permissions;
    const baseAssociate = perms.associate || perms.senior_associate || defItem.permissions.senior_associate;

    return {
      id: defItem.id,
      module: found.module || defItem.module,
      description: found.description || defItem.description,
      permissions: {
        managing_advocate: normalizeRolePermission(perms.managing_advocate, "managing_advocate"),
        senior_associate: normalizeRolePermission(perms.senior_associate || baseAssociate, "senior_associate"),
        junior_associate: normalizeRolePermission(perms.junior_associate || perms.associate, "junior_associate"),
        paralegal: normalizeRolePermission(perms.paralegal, "paralegal"),
        accounts: normalizeRolePermission(perms.accounts, "accounts"),
        associate: normalizeRolePermission(perms.senior_associate || baseAssociate, "senior_associate")
      }
    };
  });
};

export const isModuleAllowed = (
  moduleId: string,
  action: "create" | "read" | "update" | "delete",
  roleKey: RbacRoleKey | string,
  matrix: RbacMatrixItem[]
): boolean => {
  if (roleKey === "managing_advocate") {
    return true; // Admin has universal access
  }
  const item = matrix.find((m) => m.id === moduleId);
  if (!item) return true;

  const key = (roleKey === "associate" ? "senior_associate" : roleKey) as keyof typeof item.permissions;
  const rolePerm = item.permissions[key] || item.permissions.junior_associate;
  if (!rolePerm) return true;

  return rolePerm[action] === "Yes";
};


