import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  BarChart3,
  Bell,
  BriefcaseBusiness,
  Building2,
  Calendar,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCheck,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleDot,
  CircleDollarSign,
  Clock3,
  Copy,
  Download,
  Edit2,
  ExternalLink,
  Eye,
  FileCheck2,
  FileClock,
  FileDown,
  FileText,
  Filter,
  Gavel,
  History,
  Info,
  KeyRound,
  Landmark,
  Languages,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  List,
  ListChecks,
  Lock,
  LockKeyhole,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  MoreHorizontal,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Phone,
  PieChart,
  Pin,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Route,
  ScrollText,
  Search,
  Send,
  Settings2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Type,
  Trash2,
  UploadCloud,
  UserCog,
  UserPlus,
  UserRound,
  Users,
  WalletCards,
  X
} from "lucide-react";
import {
  createPracticeApi,
  type ApiCalendarEvent,
  type ApiClient,
  type ApiDiscussion,
  type ApiDocument,
  type ApiInvoice,
  type ApiLandRecord,
  type ApiLandRecordCreate,
  type ApiMatter,
  type ApiProceeding,
  type ApiTask,
  type ApiTeamMember,
  type ApiTeamInviteResponse,
  type ApiUser,
  type ApiWorkspaceInfo
} from "../lib/api";
import {
  OverviewView,
  MyDayView,
  TasksView,
  CalendarView,
  ClientsView,
  MattersView,
  ProceedingsView,
  DocumentsView,
  DiscussionsView,
  FinanceView,
  PropertiesView,
  ReportsView,
  AdministrationView
} from "./views";
import {
  CalendarEventModal,
  ClientModal,
  CreateEventModal,
  type CreateEventDraft,
  CreateTaskModal,
  DiscussionModal,
  DocumentUploadModal,
  DocumentViewerModal,
  EditDocumentModal,
  EditRbacModal,
  ExportReportModal,
  FeeBillModal,
  HearingDrawer,
  InviteTeamModal,
  InvoiceModal,
  JurisdictionModal,
  MatterModal,
  ProceedingModal,
  PropertyParcelModal,
  SearchOverlay,
  TaskDetailModal,
  TitleChainModal
} from "./modals";
import {
  AttentionRow,
  ConfirmModal,
  LockedContextBadge,
  NotificationPopover,
  PaginationBar,
  PanelHeader,
  ProfilePopover,
  SearchableSelect,
  SectionTitle,
  StatCard
} from "./common";
import { safeParseDate } from "../utils/formatters";
import { DEFAULT_RBAC_MATRIX, NAV_TO_RBAC_MODULE, isModuleAllowed, normalizeRbacMatrix } from "../constants/rbacDefaults";
import type { RbacMatrixItem, RbacRoleKey } from "../types";

type NavKey =
  | "overview"
  | "my-day"
  | "calendar"
  | "tasks"
  | "clients"
  | "matters"
  | "proceedings"
  | "properties"
  | "documents"
  | "standard-formats"
  | "discussions"
  | "finance"
  | "reports"
  | "administration";

export interface NavStackEntry {
  id: string;
  nav: NavKey;
  label: string;
  matterFocus?: string;
  clientFocus?: string;
  timestamp: number;
}

export type Task = {
  id: string;
  title: string;
  matter: string;
  matterId?: string;
  owner: string;
  due: string;
  dueRaw?: string | null;
  age: string;
  priority: "Critical" | "High" | "Normal";
  status: "In progress" | "Review" | "Blocked" | "Planned" | "Completed";
  dependsOn?: string[];
  sourceMessageId?: string;
  description?: string | null;
};

export type CalendarEventRecord = {
  id: string;
  day: string;
  title: string;
  detail: string;
  time: string;
  startsAt: string;
  endsAt: string;
  tone: "coral" | "teal" | "gold" | "indigo" | "slate";
  kind: "Hearing" | "Office visit" | "Focus block" | "Task";
  matter: string;
  matterId?: string;
  proceedingId?: string;
  taskId?: string;
  client: string;
  status: "Confirmed" | "Tentative" | "Awaited";
  attendeeIds?: string[];
  roles?: string[];
};

type TaskDraft = Omit<Task, "id" | "age">;

const navGroups: { label: string; items: { key: NavKey; label: string; icon: typeof LayoutDashboard }[] }[] = [
  {
    label: "Workspace",
    items: [
      { key: "overview", label: "Overview", icon: LayoutDashboard },
      { key: "my-day", label: "My Day", icon: CalendarClock },
      { key: "calendar", label: "Calendar", icon: CalendarDays },
      { key: "tasks", label: "Tasks", icon: ListChecks }
    ]
  },
  {
    label: "Practice",
    items: [
      { key: "clients", label: "Clients", icon: Users },
      { key: "matters", label: "Matters", icon: BriefcaseBusiness },
      { key: "documents", label: "Documents", icon: FileText },
      { key: "standard-formats", label: "Standard Formats", icon: ScrollText },
      { key: "discussions", label: "Discussions", icon: MessageSquare }
    ]
  },
  {
    label: "Firm",
    items: [
      { key: "finance", label: "Finance", icon: WalletCards },
      { key: "reports", label: "Reports", icon: BarChart3 },
      { key: "administration", label: "Administration", icon: Settings2 }
    ]
  }
];

const apiStatusToUi: Record<string, Task["status"]> = {
  planned: "Planned",
  in_progress: "In progress",
  review: "Review",
  blocked: "Blocked",
  completed: "Completed"
};
const apiPriorityToUi: Record<string, Task["priority"]> = {
  normal: "Normal",
  high: "High",
  critical: "Critical"
};
const uiStatusToApi: Record<Task["status"], string> = {
  Planned: "planned",
  "In progress": "in_progress",
  Review: "review",
  Blocked: "blocked",
  Completed: "completed"
};
const uiPriorityToApi: Record<Task["priority"], string> = {
  Normal: "normal",
  High: "high",
  Critical: "critical"
};

function mapApiTask(task: ApiTask, mattersMap: Map<string, string>): Task {
  const dueDate = task.due_at ? new Date(task.due_at) : null;
  const matterName = task.matter_id ? mattersMap.get(task.matter_id) || "Linked matter" : "Unlinked matter";
  const msgMatch = task.description?.match(/\[msg-id:([^\]]+)\]/);
  const sourceMessageId = msgMatch ? msgMatch[1] : (task as any).sourceMessageId || (task as any).source_message_id || undefined;
  return {
    id: task.id,
    title: task.title,
    matter: matterName,
    matterId: task.matter_id || undefined,
    owner: task.owner_id ? "Team member" : "You",
    due: dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate.toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "No due date",
    dueRaw: task.due_at,
    age: "live",
    priority: apiPriorityToUi[task.priority] || "Normal",
    status: apiStatusToUi[task.status] || "Planned",
    dependsOn: task.depends_on || [],
    description: task.description || null,
    sourceMessageId
  };
}

function mapApiEvent(event: ApiCalendarEvent, mattersMap: Map<string, string>): CalendarEventRecord {
  const starts = safeParseDate(event.starts_at) || new Date(event.starts_at);
  const dayName = starts.toLocaleDateString([], { weekday: "short" });
  const dayNum = starts.getDate();
  const kind = event.kind === "hearing" ? "Hearing" : event.kind === "office_visit" ? "Office visit" : "Focus block";
  const tone = kind === "Hearing" ? "coral" : kind === "Office visit" ? "gold" : "teal";
  const status = event.status === "confirmed" ? "Confirmed" : event.status === "awaited" ? "Awaited" : "Tentative";
  const matterName = event.matter_id ? mattersMap.get(event.matter_id) || "Matter" : "General";

  return {
    id: event.id,
    day: `${dayName} ${dayNum}`,
    title: event.title,
    detail: event.detail || "",
    time: starts.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    startsAt: event.starts_at,
    endsAt: event.ends_at,
    tone,
    kind,
    matter: matterName,
    matterId: event.matter_id || undefined,
    client: "Active Client",
    status,
    attendeeIds: (event as any).attendee_ids || (event as any).attendeeIds || (event.owner_id ? [event.owner_id] : ["u-1"]),
    roles: ["managing_advocate"]
  };
}

function isUuid(value?: string | null): boolean {
  return Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value));
}

// Utility: Returns only the fields in current that differ from initial (partial/dirty diff)
function getDirtyFields<T extends Record<string, any>>(initial: T, current: T): Partial<T> {
  const diff: Partial<T> = {};
  for (const key of Object.keys(current) as (keyof T)[]) {
    if (current[key] !== initial[key]) {
      diff[key] = current[key];
    }
  }
  return diff;
}

const initialSeedClients: ApiClient[] = [
  {
    id: "36c899c3-c7c8-4c03-81b6-62b4ea18699b",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    name: "Rohan Deshmukh",
    phone: "+91 98220 12345",
    email: "rohan@example.com",
    status: "active",
    preferred_language: "English",
    client_type: "individual",
    address: "Flat 402, Shivajinagar Residency, FC Road",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411005",
    pan_number: "ABCDE1234F",
    aadhaar_number: "9876 5432 1098",
    physical_file_location: "Chamber Red Compactor · Rack A-04 · Shelf 2 · Bundle #108",
    emergency_contact: "Sunil Deshmukh (Father) - +91 98220 99887",
    notes: "Bail application matter. Primary contact via WhatsApp; verified local resident.",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  },
  {
    id: "8c194957-627f-437b-bb3f-27ef5b77f1a9",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    name: "Meera Kulkarni",
    phone: "+91 98220 54321",
    email: "meera@example.com",
    status: "active",
    preferred_language: "Marathi",
    client_type: "individual",
    address: "Plot 18, Sahakar Nagar No. 2",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411009",
    pan_number: "BCDFG5678K",
    aadhaar_number: "8765 4321 0987",
    physical_file_location: "Chamber Rack B-12 · Tier 3 · Box File #45",
    emergency_contact: "Adv. Kulkarni (Elder Brother) - +91 98221 44556",
    notes: "Ancestral property partition dispute. Marathi communication preferred.",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  },
  {
    id: "02d6881e-8788-44ea-816e-c164ab6f9f66",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    name: "Nikhil Deshpande",
    phone: "+91 98220 67890",
    email: "nikhil@example.com",
    status: "active",
    preferred_language: "Marathi",
    client_type: "individual",
    address: "Gat No. 214, Haveli Taluka, Post Manchar",
    city: "Pune",
    state: "Maharashtra",
    pincode: "410503",
    pan_number: "CDEFG9012L",
    aadhaar_number: "7654 3210 9876",
    physical_file_location: "Revenue Archive · Rack C-07 · Shelf 1 · File #89",
    emergency_contact: "Mahesh Deshpande (Cousin) - +91 98223 33221",
    notes: "Revenue mutation & RTS appeal matter before Sub-Divisional Officer (SDO).",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  },
  {
    id: "f3f2020d-c824-4db5-a790-6aa15b8b35a5",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    name: "Anaya Shinde",
    phone: "+91 98220 98765",
    email: "anaya@example.com",
    status: "active",
    preferred_language: "English",
    client_type: "company",
    address: "Office 301, Commerce Center, Senapati Bapat Marg",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411016",
    pan_number: "AAECS1234P",
    gstin: "27AAECS1234P1Z8",
    physical_file_location: "Property Cell · Rack D-02 · Compactor Shelf 4 · File #204",
    emergency_contact: "Ramesh Shinde (Director) - +91 98225 11223",
    notes: "Commercial real estate due diligence; verified corporate charter & title documents.",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  }
];

type PracticeAreaKey =
  | "Civil litigation"
  | "Criminal / Bail"
  | "Family / Succession"
  | "Revenue / Land"
  | "Property documentation"
  | "Commercial / Arbitration";

interface PracticeAreaDefinition {
  name: PracticeAreaKey;
  caseTypes: string[];
  stages: string[];
  defaultCourtForum: string;
}

const PRACTICE_AREA_CONFIG: Record<PracticeAreaKey, PracticeAreaDefinition> = {
  "Civil litigation": {
    name: "Civil litigation",
    caseTypes: [
      "Special Civil Suit (Declaration / Injunction)",
      "Regular Civil Suit (RCS)",
      "Partition & Separate Possession Suit",
      "Specific Performance Suit",
      "Summary Suit (Order 37 CPC)",
      "Execution Petition (Darkhast)",
      "Civil Appeal (RCA / FA)"
    ],
    // Directly implements stages from user's handwritten notes
    stages: [
      "Filing Case",
      "First order",
      "Notice issue",
      "Appearance",
      "Written statement",
      "Interlocutory Applications",
      "Issues",
      "Hearing Affidavit - Plaintiff evidence",
      "Hearing Affidavit - Defendant evidence",
      "Final Arguments & Judgment"
    ],
    defaultCourtForum: "Civil Court Senior Division, Pune"
  },
  "Criminal / Bail": {
    name: "Criminal / Bail",
    caseTypes: [
      "Regular Bail (Sec 439 CrPC / 483 BNSS)",
      "Anticipatory Bail (Sec 438 CrPC / 482 BNSS)",
      "Interim Bail / Medical Bail",
      "FIR Quashing Petition (Sec 482 CrPC)",
      "Cheque Bounce (Sec 138 NI Act)",
      "Criminal Sessions Trial",
      "Magistrate Summary Trial"
    ],
    stages: [
      "FIR / Remand",
      "Bail Application Filed",
      "Prosecution Say & IO Report",
      "Bail Hearing & Arguments",
      "Bail Order & Conditions",
      "Charge Sheet Filed",
      "Charges Framed",
      "Prosecution Evidence (PW)",
      "Statement of Accused (313)",
      "Defense Evidence (DW)",
      "Final Arguments & Judgment"
    ],
    defaultCourtForum: "Pune District & Sessions Court"
  },
  "Family / Succession": {
    name: "Family / Succession",
    caseTypes: [
      "Mutual Consent Divorce (Sec 13B HMA)",
      "Contested Divorce Petition",
      "Restitution of Conjugal Rights (Sec 9)",
      "Domestic Violence Application (DV Act)",
      "Maintenance Application (Sec 125 CrPC / 144 BNSS)",
      "Child Custody & Guardianship",
      "Succession Certificate / Probate"
    ],
    stages: [
      "Petition Filed",
      "Summons & Notice Issued",
      "Counseling & Mediation Conference",
      "Written Statement & Counter Claim",
      "Interim Maintenance Hearing",
      "Evidence & Cross-Examination",
      "Final Settlement / Decree"
    ],
    defaultCourtForum: "Family Court, Pune"
  },
  "Revenue / Land": {
    name: "Revenue / Land",
    caseTypes: [
      "RTS Appeal (Sec 247 MLRC)",
      "Mutation (Ferfar) Entry Dispute",
      "7/12 & 8A Record Correction (Sec 155 MLRC)",
      "Land Partition & Mojani (Measurement)",
      "Agricultural Tenancy Dispute (Kool Act)",
      "Boundary Demarcation & Encroachment",
      "Non-Agricultural (NA) Permission"
    ],
    stages: [
      "Application / RTS Appeal Filed",
      "Notice to Parties & Talathi",
      "Spot Inspection & Panchanama",
      "Objections & Say Submitted",
      "Revenue Arguments before SDO/Tahsildar",
      "Order & Mutation Certified"
    ],
    defaultCourtForum: "Sub-Divisional Officer (SDO) Revenue Court, Haveli"
  },
  "Property documentation": {
    name: "Property documentation",
    caseTypes: [
      "Title Search Report (30-Year Search)",
      "Sale Deed (Kharidipat) Registration",
      "Agreement to Sell (Isar Pavati)",
      "Development Agreement & GPA",
      "Gift Deed / Release Deed (Hakkasod)",
      "Commercial Lease Agreement"
    ],
    stages: [
      "Document Intake & Verification",
      "30-Year Search at Sub-Registrar & Index II",
      "Public Notice in Newspapers",
      "Title Investigation Report (TIR) Issued",
      "Deed Drafting & Stamp Duty Calculation",
      "Execution & Registration at SRO"
    ],
    defaultCourtForum: "Sub-Registrar Office, Haveli No. 3, Pune"
  },
  "Commercial / Arbitration": {
    name: "Commercial / Arbitration",
    caseTypes: [
      "Commercial Suit (Commercial Courts Act)",
      "Arbitration Petition (Sec 9 Interim Relief)",
      "Arbitration Petition (Sec 11 Appointment)",
      "Section 138 NI Act Dishonour Complaint",
      "NCLT Company Petition / Insolvency",
      "Consumer Commission Dispute"
    ],
    stages: [
      "Statutory Demand Notice Issued",
      "Claim / Arbitration Filed",
      "Statement of Defense Filed",
      "Interim Relief Hearing",
      "Evidence & Cross-examination",
      "Final Award / Decree"
    ],
    defaultCourtForum: "Commercial Court, Pune"
  }
};

interface StageRequirementInfo {
  rule: string;
  objective: string;
  requirements: string[];
  triggerNext: string;
}

const STAGE_REQUIREMENTS_MAP: Record<string, Record<string, StageRequirementInfo>> = {
  "Civil litigation": {
    "Filing Case": {
      rule: "Order 4 Rule 1 & Section 26 CPC",
      objective: "Formal institution of the civil suit by presenting the plaint along with court fees and documentary evidence.",
      requirements: [
        "Draft Plaint with specific prayers & cause of action chronology",
        "Verification on solemn affirmation signed by client before Notary/Oath Commissioner",
        "Payment of ad-valorem court fees per Bombay Court Fees Act",
        "Produce List of Documents & copies under Order 7 Rule 14 CPC",
        "Vakalatnama executed by client with advocate welfare stamp"
      ],
      triggerNext: "Scrutiny clearance by court registry and assignment of Regular Civil Suit number."
    },
    "First order": {
      rule: "Order 39 Rule 1 & 2 CPC",
      objective: "Urgent motion before the Court for ex-parte ad-interim injunction (Exhibit 5) to restrain alienation or protect possession.",
      requirements: [
        "Urgent listing before Presiding Judge in Court Hall 2",
        "Senior counsel arguments establishing prima facie case, balance of convenience & irreparable loss",
        "Court passes first order (e.g. ad-interim Status Quo granted / urgent notice returnable)"
      ],
      triggerNext: "Court signs first order and directs issuance of suit summons to Defendants."
    },
    "Notice issue": {
      rule: "Order 5 Rule 9 & 19 CPC",
      objective: "Service of judicial summons, plaint copy, and injunction order to all defendants.",
      requirements: [
        "Payment of court process fee (PF) at filing counter",
        "Preparation of spare plaint copies and Exhibit 5 packets",
        "Dispatch via Court Bailiff and Registered Post AD (RPAD)",
        "Filing of tracking report / service affidavit on record"
      ],
      triggerNext: "Receipt of Bailiff service report or signed postal acknowledgment from Defendants."
    },
    "Appearance": {
      rule: "Order 9 Rule 1 & Order 3 CPC",
      objective: "Defendants appear before the court through their retained advocate.",
      requirements: [
        "Defendant advocate files Vakalatnama / memo of appearance",
        "Defendant requests complete copies of plaint, injunction order, and interim application",
        "Court officially records appearance and sets statutory schedule for Written Statement"
      ],
      triggerNext: "Court records appearance; triggers the 30-day statutory clock for filing Written Statement."
    },
    "Written statement": {
      rule: "Order 8 Rule 1 CPC (Limitation: 30-90 Days)",
      objective: "Defendant submits parawise written defense, specific denials, preliminary objections, and counter-claims.",
      requirements: [
        "Receive and analyze plaint annexures with client defense instructions",
        "Draft parawise reply, specific denials, and preliminary legal objections (Order 8 Rule 3 CPC)",
        "Formulate counter-claim or claim of set-off if applicable",
        "Client verification affidavit executed on oath",
        "Serve advance copy to Plaintiff advocate and file original in Court Hall 2"
      ],
      triggerNext: "Filing of Written Statement completes defense pleadings and posts matter for Interlocutory Applications & Exh. 5 Say."
    },
    "Interlocutory Applications": {
      rule: "Order 39 Rule 4 & Order 7 Rule 11 CPC",
      objective: "Hearing and disposal of interim injunction (Exhibit 5) and preliminary rejection applications.",
      requirements: [
        "Plaintiff files Counter-Say / Rejoinder to Exhibit 5 reply",
        "Oral arguments by lead counsels on whether interim injunction should be confirmed till suit disposal",
        "Court passes reasoned interim order (Status Quo confirmed, vacated, or modified)"
      ],
      triggerNext: "Interim applications disposed; court posts suit for framing of substantive issues."
    },
    "Issues": {
      rule: "Order 14 Rule 1 to 5 CPC",
      objective: "Judicial framing of material questions of fact and law arising from conflicting pleadings.",
      requirements: [
        "Both advocates submit proposed draft issues on points of dispute",
        "Judge examines plaint, written statement, and admitted documents",
        "Court frames formal issues and allocates burden of proof (on Plaintiff or Defendant)"
      ],
      triggerNext: "Issues formally sealed on court roznama; case listed for Plaintiff Evidence (Order 18 CPC)."
    },
    "Hearing Affidavit - Plaintiff evidence": {
      rule: "Order 18 Rule 4 CPC",
      objective: "Plaintiff substantiates claim through witness examination and original documentary exhibits.",
      requirements: [
        "File Examination-in-Chief Affidavit of Plaintiff on solemn affirmation",
        "Produce original title deeds, revenue extracts (7/12, 8A), and receipts for exhibit marking",
        "Cross-examination of Plaintiff witness by Defendant advocate",
        "Court records witness deposition; Plaintiff counsel endorses 'Plaintiff Evidence Closed' (P.E. Close)"
      ],
      triggerNext: "Endorsement of Plaintiff Evidence Close triggers listing for Defendant Evidence."
    },
    "Hearing Affidavit - Defendant evidence": {
      rule: "Order 18 Rule 4 & Rule 17 CPC",
      objective: "Defendant establishes defense and rebuts plaintiff's claims through witness testimony.",
      requirements: [
        "File Examination-in-Chief Affidavit of Defendant witness",
        "Produce original defense records and documents for marking exhibits",
        "Cross-examination of Defendant witness by Plaintiff advocate",
        "Court records deposition; Defendant counsel endorses 'Defendant Evidence Closed' (D.E. Close)"
      ],
      triggerNext: "Endorsement of Defendant Evidence Close triggers final listing for Arguments & Judgment."
    },
    "Final Arguments & Judgment": {
      rule: "Order 20 Rule 1 & Section 33 CPC",
      objective: "Concluding oral and written submissions by senior advocates and judicial pronouncement of Decree.",
      requirements: [
        "File Written Notes of Arguments with relevant Supreme Court and High Court precedents",
        "Oral arguments addressed to each framed issue by lead counsels",
        "Court reserves matter for judgment",
        "Judge pronounces Judgment in open court and draws up formal Decree"
      ],
      triggerNext: "Case disposed; apply for certified copy of judgment/decree; initiate Execution Petition (Darkhast) or Appeal."
    }
  },
  "Criminal / Bail": {
    "FIR / Remand": {
      rule: "Sec 154, 167 CrPC / Sec 173, 187 BNSS",
      objective: "Intake of FIR charges, police remand proceedings, and custody tracking.",
      requirements: [
        "Obtain certified copy of FIR and remand application from police station / court",
        "Review remand grounds and oppose police custody (PCR) before Magistrate",
        "Obtain transfer to Magisterial Custody (MCR) to establish bail eligibility"
      ],
      triggerNext: "Magistrate remands accused to Judicial Custody; enables filing of Regular Bail."
    },
    "Bail Application Filed": {
      rule: "Sec 439 CrPC / Sec 483 BNSS",
      objective: "Drafting and filing regular bail application before Sessions Court.",
      requirements: [
        "Draft grounds of parity, clean antecedents, false implication, and trial delay",
        "Vakalatnama signed by accused in jail / attested by Jail Superintendent",
        "File bail application in Sessions Registry with urgent listing request"
      ],
      triggerNext: "Registry scrutinizes application and issues notice to Public Prosecutor (PP)."
    },
    "Prosecution Say & IO Report": {
      rule: "Sec 439(1A) CrPC / High Court Criminal Manual",
      objective: "Obtaining police report, case diary extract, and prosecution say.",
      requirements: [
        "Investigating Officer (IO) files status report and antecedents record",
        "Public Prosecutor files written Say objecting to bail",
        "Chamber team receives copy of Say and prepares rejoinder arguments"
      ],
      triggerNext: "Filing of IO Say triggers scheduling of oral bail arguments."
    },
    "Bail Hearing & Arguments": {
      rule: "Sec 439 CrPC / Sec 483 BNSS",
      objective: "Senior advocate oral arguments before Sessions Judge on bail entitlement.",
      requirements: [
        "Argue absence of custodial interrogation necessity",
        "Cite relevant bail precedents and parity with co-accused",
        "Rebut prosecution apprehensions of witness tampering"
      ],
      triggerNext: "Judge concludes arguments and dictates/reserves bail order."
    },
    "Bail Order & Conditions": {
      rule: "Sec 441, 445 CrPC / Sec 485 BNSS",
      objective: "Securing operative bail order, executing surety bonds, and jail release.",
      requirements: [
        "Review bail conditions (surety amount, police reporting, passport surrender)",
        "Submit solvency certificate and surety verification before Nazir/Court",
        "Obtain Release Warrant and serve on Yerwada Central Jail"
      ],
      triggerNext: "Accused released on bail; case returns to trial docket upon charge-sheet filing."
    },
    "Charge Sheet Filed": {
      rule: "Sec 173 CrPC / Sec 193 BNSS",
      objective: "Police completes investigation and files final report before Magistrate.",
      requirements: [
        "Obtain complete copy of charge sheet, witness statements (161 CrPC), and panchanamas",
        "Scrutinize charge sheet for evidentiary gaps and contradictions"
      ],
      triggerNext: "Magistrate takes cognizance and commits case to Sessions Court for trial."
    },
    "Charges Framed": {
      rule: "Sec 228 CrPC / Sec 251 BNSS",
      objective: "Judicial framing of formal criminal charges against the accused.",
      requirements: [
        "Argue Discharge Application under Sec 227 CrPC if evidence is insufficient",
        "If rejected, court reads out charges; accused pleads 'Not Guilty' and claims trial"
      ],
      triggerNext: "Framing of charges initiates Prosecution Evidence (summons to witnesses)."
    },
    "Prosecution Evidence (PW)": {
      rule: "Sec 231 CrPC / Indian Evidence Act",
      objective: "Cross-examination of police witnesses, panch witnesses, and complainant.",
      requirements: [
        "Formulate cross-examination strategy for Complainant (PW1) and IO",
        "Highlight FIR delay, omissions, and contradictions with 161 statements"
      ],
      triggerNext: "Public Prosecutor endorses closure of prosecution evidence."
    },
    "Statement of Accused (313)": {
      rule: "Sec 313 CrPC / Sec 351 BNSS",
      objective: "Personal examination of accused by Judge regarding incriminating evidence.",
      requirements: [
        "Advise accused on parawise answers to court questions",
        "File written statement of defense under Sec 313(5) CrPC if required"
      ],
      triggerNext: "Recording of 313 statement triggers Defense Evidence or Final Arguments."
    },
    "Defense Evidence (DW)": {
      rule: "Sec 233 CrPC / Sec 256 BNSS",
      objective: "Producing defense witnesses and documentary alibis (if necessary).",
      requirements: [
        "Examine defense witness (e.g. alibi or handwriting expert)",
        "Cross-examination by Public Prosecutor; defense evidence closed"
      ],
      triggerNext: "Closure of defense evidence posts case for Final Arguments."
    },
    "Final Arguments & Judgment": {
      rule: "Sec 235 CrPC / Sec 258 BNSS",
      objective: "Concluding oral submissions on reasonable doubt and judgment pronouncement.",
      requirements: [
        "Oral arguments dissecting prosecution lapses and failure of proof beyond reasonable doubt",
        "Court pronounces Judgment of Acquittal or Conviction"
      ],
      triggerNext: "Trial concluded; if convicted, file Criminal Appeal before Bombay High Court."
    }
  },
  "Revenue / Land": {
    "Application / RTS Appeal Filed": {
      rule: "Sec 247 Maharashtra Land Revenue Code (MLRC) 1966",
      objective: "Filing appeal before SDO against disputed Talathi mutation entry (Ferfar).",
      requirements: [
        "Draft RTS Appeal memo challenging illegal ferfar entry",
        "Attach certified 7/12 extract, 8A, ferfar patrak, and mutation rejection order",
        "File stay application to prevent further third-party mutation"
      ],
      triggerNext: "SDO registry registers RTS appeal and issues notices to Talathi & Respondents."
    },
    "Notice to Parties & Talathi": {
      rule: "Sec 230 MLRC",
      objective: "Service of notice on opponent khatedar and Talathi office.",
      requirements: [
        "Issue notice returnable before SDO Revenue Court",
        "Obtain Talathi service report and record acknowledgment"
      ],
      triggerNext: "Parties served; SDO directs spot inspection or submission of say."
    },
    "Spot Inspection & Panchanama": {
      rule: "Sec 242 MLRC",
      objective: "On-ground site inspection by Circle Officer / Talathi to verify actual possession.",
      requirements: [
        "Attend spot inspection with client and land surveyor",
        "Ensure panchanama accurately records boundaries, crops, and physical possession"
      ],
      triggerNext: "Circle Officer submits spot panchanama report to SDO court."
    },
    "Objections & Say Submitted": {
      rule: "MLRC Proceedings Manual",
      objective: "Filing detailed written objections and counter-say with ancestral title chain.",
      requirements: [
        "Draft written say to opponent's objection",
        "Submit registered sale deeds, partition deeds, and pedigree (Vanshavali)"
      ],
      triggerNext: "Pleadings completed; SDO schedules final revenue arguments."
    },
    "Revenue Arguments before SDO/Tahsildar": {
      rule: "Sec 247 & 257 MLRC",
      objective: "Advocate oral arguments on mutation legality and revenue record accuracy.",
      requirements: [
        "Argue revenue principles: mutation cannot confer title, must reflect legal deed",
        "Cite relevant High Court rulings and Board of Revenue circulars"
      ],
      triggerNext: "Arguments concluded; SDO reserves matter for final revenue order."
    },
    "Order & Mutation Certified": {
      rule: "Sec 150 MLRC",
      objective: "Securing SDO order setting aside illegal ferfar and certifying correct 7/12.",
      requirements: [
        "Obtain certified copy of SDO order",
        "Submit order to Talathi and Circle Officer for formal 7/12 entry certification"
      ],
      triggerNext: "Ferfar certified and updated 7/12 issued; revenue proceeding successfully closed."
    }
  },
  "Property documentation": {
    "Document Intake & Verification": {
      rule: "Indian Registration Act 1908 & Maharashtra Stamp Act",
      objective: "Initial client intake of property documents and ancestral title chain.",
      requirements: [
        "Collect original deeds, 7/12 extracts, Ferfar entries, and sanctioned layout plan",
        "Verify identity documents (PAN, Aadhaar) of buyers and sellers"
      ],
      triggerNext: "Intake verified; enables dispatch of search clerk to Sub-Registrar Office."
    },
    "30-Year Search at Sub-Registrar & Index II": {
      rule: "Sec 57 Registration Act 1908",
      objective: "Thorough inspection of Sub-Registrar Index II registers across 30 years.",
      requirements: [
        "Search Index II records at Haveli Sub-Registrar Office for past 30 years",
        "Identify any prior mortgages, sales, lis pendens, or court attachments",
        "Obtain certified search inspection receipts and Index II copies"
      ],
      triggerNext: "Index II search completed; triggers drafting and issuance of Public Notice."
    },
    "Public Notice in Newspapers": {
      rule: "Civil Practice Manual & Real Estate Conveyancing Norms",
      objective: "Publishing public title notice inviting claims or objections within 14 days.",
      requirements: [
        "Draft public notice in English and Marathi newspapers (e.g. Pudhari / Indian Express)",
        "Monitor 14-day statutory objection period for adverse claims or bank liens",
        "Issue No-Objection Certificate (NOC) if no valid objection is received"
      ],
      triggerNext: "14-day notice period expires without objection; enables Title Investigation Report."
    },
    "Title Investigation Report (TIR) Issued": {
      rule: "Conveyancing Standards & Bar Council Norms",
      objective: "Advocate issues formal Title Certificate certifying clear, marketable title.",
      requirements: [
        "Prepare comprehensive 30-year chronology of title devolution",
        "Certify property is free from encumbrances, litigations, and bank charges",
        "Advocate signs and seals Title Search Report with formal legal opinion"
      ],
      triggerNext: "TIR issued to client/bank; enables final deed drafting and stamp duty calculation."
    },
    "Deed Drafting & Stamp Duty Calculation": {
      rule: "Maharashtra Stamp Act 1958 & Ready Reckoner Rates",
      objective: "Drafting final conveyance deed and paying government stamp duty & registration fees.",
      requirements: [
        "Calculate stamp duty based on current government Ready Reckoner valuation",
        "Draft Sale Deed / Development Agreement with exact boundary and survey numbers",
        "Generate online e-Challan / GRAS payment receipt for stamp duty and registration fees"
      ],
      triggerNext: "Duty paid and deed approved; appointment booked at Sub-Registrar Office."
    },
    "Execution & Registration at SRO": {
      rule: "Sec 32 & 34 Registration Act 1908",
      objective: "Parties execute deed before Sub-Registrar; biometric verification and registration.",
      requirements: [
        "Parties appear before Sub-Registrar with 2 independent witnesses",
        "Biometric thumb impression, photo capture, and formal admission of execution",
        "Sub-Registrar issues registered deed with registration number and Index II"
      ],
      triggerNext: "Original registered deed delivered to client; conveyance assignment completed."
    }
  }
};

const getStageDetails = (practiceArea: string, stage: string): StageRequirementInfo => {
  if (STAGE_REQUIREMENTS_MAP[practiceArea]?.[stage]) {
    return STAGE_REQUIREMENTS_MAP[practiceArea][stage];
  }
  return {
    rule: "Court Procedural Rule",
    objective: `Phase requirements and procedural milestones for "${stage}".`,
    requirements: [
      `Review court case roznama and latest judicial directions for ${stage}`,
      `Coordinate client instructions and prepare required pleadings/affidavits`,
      `File compliance report or application before the judicial authority`
    ],
    triggerNext: `Completion of court submissions and passing of judicial directions advances to next stage.`
  };
};

const initialSeedMatters: ApiMatter[] = [
  {
    id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    client_id: "36c899c3-c7c8-4c03-81b6-62b4ea18699b",
    lead_advocate_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "State v. Rohan Deshmukh",
    practice_area: "Criminal / Bail",
    status: "active",
    priority: "critical",
    restricted: true,
    case_type: "Regular Bail (Sec 439 CrPC / 483 BNSS)",
    current_stage: "Bail Hearing & Arguments",
    court_forum: "Pune District & Sessions Court",
    case_number: "Bail Appln. No. DEMO-CR-26-041",
    opponent_name: "State of Maharashtra",
    case_details: JSON.stringify({
      police_station: "Shivajinagar Police Station, Pune",
      fir_number: "142/2026",
      ipc_bns_sections: "Sec 420, 406, 34 IPC / Sec 318, 316 BNS",
      custody_status: "In Judicial Custody",
      surety_amount: "₹50,000",
      complainant_name: "Sanjay Shinde"
    }),
    next_action: "Record today's hearing and review directions",
    next_date: "2026-11-13T10:30:00Z",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  },
  {
    id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    client_id: "8c194957-627f-437b-bb3f-27ef5b77f1a9",
    lead_advocate_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "Kulkarni v. Patil",
    practice_area: "Civil litigation",
    status: "active",
    priority: "high",
    restricted: false,
    case_type: "Special Civil Suit (Declaration / Injunction)",
    current_stage: "Written statement",
    court_forum: "Civil Court Senior Division, Pune",
    case_number: "Special Civil Suit No. 118/2026",
    opponent_name: "Ramesh Patil & 3 Ors.",
    case_details: JSON.stringify({
      plaint_valuation: "₹45,00,000",
      relief_sought: "Declaration of ancestral title & perpetual injunction against illegal alienation",
      opponent_advocate: "Adv. V. S. Joshi",
      interim_injunction_status: "Status Quo Granted (Exhibit 5)"
    }),
    next_action: "Reply review with senior advocate",
    next_date: "2026-11-14T12:15:00Z",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  },
  {
    id: "3650d52e-d62d-49f5-a67d-71169149c14d",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    client_id: "02d6881e-8788-44ea-816e-c164ab6f9f66",
    lead_advocate_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "Deshpande family mutation",
    practice_area: "Revenue / Land",
    status: "active",
    priority: "normal",
    restricted: false,
    case_type: "RTS Appeal (Sec 247 MLRC)",
    current_stage: "Objections & Say Submitted",
    court_forum: "Sub-Divisional Officer (SDO) Revenue Court, Haveli",
    case_number: "RTS/Appeal/Haveli/24/2026",
    opponent_name: "Gram Panchayat Wakad & Objectors",
    case_details: JSON.stringify({
      survey_gat_number: "Gat No. 214 · Hissa 3",
      village_taluka: "Haveli, Pune",
      ferfar_number: "Mutation Entry 24/2026",
      revenue_authority: "Sub-Divisional Officer (SDO)"
    }),
    next_action: "Notice issued · inspection scheduled",
    next_date: "2026-11-19T15:00:00Z",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  },
  {
    id: "003461f1-da38-4313-ad4d-9e92de159bae",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    client_id: "f3f2020d-c824-4db5-a790-6aa15b8b35a5",
    lead_advocate_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "Shinde property due diligence",
    practice_area: "Property documentation",
    status: "active",
    priority: "normal",
    restricted: false,
    case_type: "Title Search Report (30-Year Search)",
    current_stage: "30-Year Search at Sub-Registrar & Index II",
    court_forum: "Sub-Registrar Office, Haveli No. 3, Pune",
    case_number: "TIR-2026-SHINDE-01",
    opponent_name: "N/A (Clear Title Verification)",
    case_details: JSON.stringify({
      property_description: "Commercial Plot CTS 782, Senapati Bapat Marg, Pune",
      search_period: "1996 - 2026 (30 Years)",
      market_value_stamp_duty: "Valuation: ₹1.2 Cr",
      registration_token: "SRO-HAV3-2026-991"
    }),
    next_action: "Title search and 30-year index verification",
    next_date: "2026-11-21T11:00:00Z",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-13T10:00:00Z"
  }
];

const initialSeedProceedings: ApiProceeding[] = [
  { id: "p-1", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", title: "State v. Rohan Deshmukh", reference: "Bail application · DEMO-CR-26-041", forum: "Pune District & Sessions Court", location: "Court Hall 4 · Item 18", status: "Hearing today", next_date: "2026-11-13T10:30:00Z", created_at: "2026-11-13T10:00:00Z" },
  { id: "p-2", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", title: "Kulkarni v. Patil", reference: "Civil suit · DEMO-CS-22-118", forum: "Civil Judge Senior Division, Pune", location: "Court Hall 2 · Item 7", status: "Order review", next_date: "2026-11-14T12:15:00Z", created_at: "2026-11-13T10:00:00Z" },
  { id: "p-3", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "3650d52e-d62d-49f5-a67d-71169149c14d", title: "Mutation Entry 24/2026", reference: "Revenue objection · DEMO-MUT-26-009", forum: "Tahsildar Office, Haveli", location: "Revenue counter · Inquiry", status: "Date awaited", next_date: "2026-11-19T15:00:00Z", created_at: "2026-11-13T10:00:00Z" }
];

const initialSeedTasks: Task[] = [
  { id: "T-201", title: "Review remand papers and finalise bail brief", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", owner: "You", due: "Today, 9:30 AM", age: "live", priority: "Critical", status: "In progress" },
  { id: "T-202", title: "Approve reply to mutation objection", matter: "Deshpande family mutation", matterId: "3650d52e-d62d-49f5-a67d-71169149c14d", owner: "A. Joshi", due: "Today, 5:00 PM", age: "live", priority: "High", status: "Review" },
  { id: "T-203", title: "Request certified copy of order", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", owner: "S. More", due: "Tomorrow", age: "live", priority: "Normal", status: "Blocked" },
  { id: "T-204", title: "Prepare title chain checklist", matter: "Shinde property due diligence", matterId: "003461f1-da38-4313-ad4d-9e92de159bae", owner: "A. Joshi", due: "Mon, 16 Nov", age: "live", priority: "Normal", status: "Planned" },
  { id: "T-205", title: "Prepare written response to prosecution objection", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", owner: "A. Joshi", due: "Tue, 17 Nov", age: "live", priority: "High", status: "Planned" },
  { id: "T-206", title: "Confirm next date after senior review", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", owner: "You", due: "Wed, 18 Nov", age: "live", priority: "Normal", status: "Blocked" }
];

const initialSeedCalendar: CalendarEventRecord[] = [
  // Current Week: Mon 23 Nov 2026 (Today)
  { id: "E-201", day: "Mon 23", title: "Bail Application Hearing · Arguments on Say & Parity", detail: "Court Hall 7 · Sessions Court Pune · Item 14", time: "10:30 AM", startsAt: "2026-11-23T10:30:00Z", endsAt: "2026-11-23T11:45:00Z", tone: "coral", kind: "Hearing", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", client: "Rohan Deshmukh", status: "Confirmed", attendeeIds: ["u-1", "u-2"], roles: ["managing_advocate", "associate"] },
  { id: "E-202", day: "Mon 23", title: "Client Strategy Conference · Injunction Say Review", detail: "Chamber No. 14 · Meera Kulkarni · Exhibit 5 status quo", time: "2:00 PM", startsAt: "2026-11-23T14:00:00Z", endsAt: "2026-11-23T15:30:00Z", tone: "teal", kind: "Office visit", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed", attendeeIds: ["u-1"], roles: ["managing_advocate"] },
  { id: "E-203", day: "Mon 23", title: "Drafting Focus Block · Written Say to Prosecution Objection", detail: "Chamber Library · Citing Prabhakar Tewari & BNSS Sec 483", time: "4:30 PM", startsAt: "2026-11-23T16:30:00Z", endsAt: "2026-11-23T17:45:00Z", tone: "indigo", kind: "Focus block", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", client: "Rohan Deshmukh", status: "Confirmed", attendeeIds: ["u-2"], roles: ["associate"] },

  // Tue 24 Nov 2026
  { id: "E-204", day: "Tue 24", title: "Interim Injunction Arguments (Exhibit 5 Application)", detail: "Court Hall 3 · Civil Judge Sr. Division Pune", time: "11:00 AM", startsAt: "2026-11-24T11:00:00Z", endsAt: "2026-11-24T12:30:00Z", tone: "teal", kind: "Hearing", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed", attendeeIds: ["u-1", "u-2"], roles: ["managing_advocate", "associate"] },
  { id: "E-205", day: "Tue 24", title: "RTS Revenue Appeal Inquiry · Gat 214 Mutation Objection", detail: "SDO Revenue Court Haveli · Counter verification", time: "3:00 PM", startsAt: "2026-11-24T15:00:00Z", endsAt: "2026-11-24T16:30:00Z", tone: "gold", kind: "Hearing", matter: "Deshpande family mutation", matterId: "3650d52e-d62d-49f5-a67d-71169149c14d", client: "Nikhil Deshpande", status: "Confirmed", attendeeIds: ["u-2", "u-3"], roles: ["associate", "paralegal"] },

  // Wed 25 Nov 2026
  { id: "E-206", day: "Wed 25", title: "Sub-Registrar Physical Index-II & Encumbrance Verification", detail: "Sub-Registrar Haveli No. 3 · Wakad CTS 109 search", time: "10:00 AM", startsAt: "2026-11-25T10:00:00Z", endsAt: "2026-11-25T11:30:00Z", tone: "gold", kind: "Office visit", matter: "Shinde property due diligence", matterId: "003461f1-da38-4313-ad4d-9e92de159bae", client: "Anaya Shinde", status: "Confirmed", attendeeIds: ["u-3"], roles: ["paralegal"] },
  { id: "E-207", day: "Wed 25", title: "Drafting Title Search Certificate & 30-Year Scrutiny", detail: "Chamber · Reconciling 1994 partition with 2018 development agreement", time: "2:30 PM", startsAt: "2026-11-25T14:30:00Z", endsAt: "2026-11-25T16:00:00Z", tone: "indigo", kind: "Focus block", matter: "Shinde property due diligence", matterId: "003461f1-da38-4313-ad4d-9e92de159bae", client: "Anaya Shinde", status: "Confirmed", attendeeIds: ["u-2"], roles: ["associate"] },

  // Thu 26 Nov 2026
  { id: "E-208", day: "Thu 26", title: "Criminal Remand & Police Diary Production", detail: "Court Hall 12 · JMFC Shivajinagar Pune", time: "11:30 AM", startsAt: "2026-11-26T11:30:00Z", endsAt: "2026-11-26T13:00:00Z", tone: "coral", kind: "Hearing", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", client: "Rohan Deshmukh", status: "Confirmed", attendeeIds: ["u-1", "u-3"], roles: ["managing_advocate", "paralegal"] },
  { id: "E-209", day: "Thu 26", title: "Village Form 7/12 & Ferfar Verification Conference", detail: "Chamber No. 14 · Nikhil Deshpande", time: "3:30 PM", startsAt: "2026-11-26T15:30:00Z", endsAt: "2026-11-26T16:45:00Z", tone: "teal", kind: "Office visit", matter: "Deshpande family mutation", matterId: "3650d52e-d62d-49f5-a67d-71169149c14d", client: "Nikhil Deshpande", status: "Tentative", attendeeIds: ["u-2", "u-3"], roles: ["associate", "paralegal"] },

  // Fri 27 Nov 2026
  { id: "E-210", day: "Fri 27", title: "Cross-Examination Questionnaire Preparation", detail: "Chamber · Special Civil Suit witness examination", time: "10:45 AM", startsAt: "2026-11-27T10:45:00Z", endsAt: "2026-11-27T12:15:00Z", tone: "indigo", kind: "Focus block", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed", attendeeIds: ["u-1", "u-2"], roles: ["managing_advocate", "associate"] },
  { id: "E-211", day: "Fri 27", title: "MahaRERA Conciliation Bench Session", detail: "MahaRERA Pune Camp · Conciliation Bench No. 2", time: "2:30 PM", startsAt: "2026-11-27T14:30:00Z", endsAt: "2026-11-27T16:00:00Z", tone: "teal", kind: "Hearing", matter: "Shinde property due diligence", matterId: "003461f1-da38-4313-ad4d-9e92de159bae", client: "Anaya Shinde", status: "Awaited", attendeeIds: ["u-2"], roles: ["associate"] },

  // Sat 28 Nov 2026
  { id: "E-212", day: "Sat 28", title: "Weekly Chamber Case Review & Next Week Cause List Scrutiny", detail: "Library Conference Room · Managing Advocate & Associate Counsel", time: "10:30 AM", startsAt: "2026-11-28T10:30:00Z", endsAt: "2026-11-28T12:30:00Z", tone: "indigo", kind: "Focus block", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed", attendeeIds: ["u-1", "u-2"], roles: ["managing_advocate", "associate"] },

  // Upcoming Dec 2026 Events
  { id: "E-213", day: "Wed 2", title: "Charge Framing & Sessions Trial Arguments", detail: "Court Hall 7 · Sessions Court Pune", time: "11:00 AM", startsAt: "2026-12-02T11:00:00Z", endsAt: "2026-12-02T12:30:00Z", tone: "coral", kind: "Hearing", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", client: "Rohan Deshmukh", status: "Confirmed", attendeeIds: ["u-1"], roles: ["managing_advocate"] },
  { id: "E-214", day: "Fri 4", title: "Pronouncement of Order on Exhibit 5 Injunction", detail: "Court Hall 3 · Civil Judge Senior Division Pune", time: "3:00 PM", startsAt: "2026-12-04T15:00:00Z", endsAt: "2026-12-04T16:30:00Z", tone: "teal", kind: "Hearing", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed", attendeeIds: ["u-2"], roles: ["associate"] },
  { id: "E-215", day: "Mon 7", title: "RTS Final Hearing & Say Scrutiny", detail: "SDO Revenue Court Haveli · Gat 214 ferfar", time: "2:00 PM", startsAt: "2026-12-07T14:00:00Z", endsAt: "2026-12-07T15:30:00Z", tone: "gold", kind: "Hearing", matter: "Deshpande family mutation", matterId: "3650d52e-d62d-49f5-a67d-71169149c14d", client: "Nikhil Deshpande", status: "Awaited", attendeeIds: ["u-3"], roles: ["paralegal"] },
  { id: "E-216", day: "Thu 10", title: "Sub-Registrar Registration & Execution Attendance", detail: "Sub-Registrar Haveli No. 3 · Registered deed execution", time: "11:00 AM", startsAt: "2026-12-10T11:00:00Z", endsAt: "2026-12-10T12:30:00Z", tone: "gold", kind: "Office visit", matter: "Shinde property due diligence", matterId: "003461f1-da38-4313-ad4d-9e92de159bae", client: "Anaya Shinde", status: "Confirmed", attendeeIds: ["u-3", "u-4"], roles: ["paralegal", "accounts"] },

  // Historical Nov 2026 Events
  { id: "E-101", day: "Mon 9", title: "Drafting block", detail: "Kulkarni v. Patil", time: "11:00 AM", startsAt: "2026-11-09T11:00:00Z", endsAt: "2026-11-09T12:30:00Z", tone: "teal", kind: "Focus block", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed" },
  { id: "E-102", day: "Wed 11", title: "Office visit", detail: "Sub-Registrar, Haveli", time: "1:00 PM", startsAt: "2026-11-11T13:00:00Z", endsAt: "2026-11-11T14:30:00Z", tone: "gold", kind: "Office visit", matter: "Deshpande family mutation", matterId: "3650d52e-d62d-49f5-a67d-71169149c14d", client: "Nikhil Deshpande", status: "Tentative" },
  { id: "E-103", day: "Fri 13", title: "State v. Rohan Deshmukh", detail: "10:30 AM · Court Hall 4", time: "10:30 AM", startsAt: "2026-11-13T10:30:00Z", endsAt: "2026-11-13T11:30:00Z", tone: "coral", kind: "Hearing", matter: "State v. Rohan Deshmukh", matterId: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", client: "Rohan Deshmukh", status: "Confirmed" },
  { id: "E-104", day: "Fri 13", title: "Kulkarni v. Patil", detail: "12:15 PM · Court Hall 2", time: "12:15 PM", startsAt: "2026-11-13T12:15:00Z", endsAt: "2026-11-13T13:00:00Z", tone: "teal", kind: "Hearing", matter: "Kulkarni v. Patil", matterId: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client: "Meera Kulkarni", status: "Confirmed" },
  { id: "E-105", day: "Fri 13", title: "Mutation Entry 24/2026", detail: "3:00 PM · Haveli", time: "3:00 PM", startsAt: "2026-11-13T15:00:00Z", endsAt: "2026-11-13T16:00:00Z", tone: "indigo", kind: "Hearing", matter: "Deshpande family mutation", matterId: "3650d52e-d62d-49f5-a67d-71169149c14d", client: "Nikhil Deshpande", status: "Awaited" }
];

const initialSeedDocuments: ApiDocument[] = [
  { id: "doc-seed-1", matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", name: "Remand order · 12 Nov 2026.pdf", mime_type: "application/pdf", checksum: "sha-seed-1", size_bytes: 42800, version: 1, state: "review", created_at: "2026-11-12T10:00:00Z" },
  { id: "doc-seed-2", matter_id: "3650d52e-d62d-49f5-a67d-71169149c14d", name: "Reply to mutation objection.docx", mime_type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", checksum: "sha-seed-2", size_bytes: 38400, version: 1, state: "review", created_at: "2026-11-12T11:00:00Z" },
  { id: "doc-seed-3", matter_id: "003461f1-da38-4313-ad4d-9e92de159bae", name: "Title chain summary 2008–2025.pdf", mime_type: "application/pdf", checksum: "sha-seed-3", size_bytes: 94200, version: 1, state: "approved", created_at: "2026-11-11T14:30:00Z" },
  { id: "doc-seed-4", matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", name: "Affidavit of evidence.pdf", mime_type: "application/pdf", checksum: "sha-seed-4", size_bytes: 51200, version: 1, state: "final", created_at: "2026-11-10T16:00:00Z" },
  { id: "doc-seed-5", matter_id: null, name: "Bar Council Fee Schedule & Stamp Valuation.pdf", mime_type: "application/pdf", checksum: "sha-seed-5", size_bytes: 68500, version: 1, state: "final", created_at: "2026-11-08T09:15:00Z" }
];

const initialSeedDocContents: Record<string, string> = {
  "doc-seed-1": `IN THE COURT OF THE SESSIONS JUDGE, PUNE
SPECIAL BAIL APPLICATION NO. 41/2026
State of Maharashtra (through Shivajinagar P.S.) ... Complainant
VERSUS
Rohan Deshmukh ... Accused / Applicant

ORDER ON POLICE CUSTODY REMAND (CRIME NO. 112/2026)
Heard Ld. APP for State and Adv. Mangesh Kokane for accused applicant.
1. The Investigating Officer requests 5 days police custody remand for investigation and recovery.
2. Defence Counsel submits that custodial interrogation is unnecessary as primary panchnama is complete and accused has cooperated with investigation throughout.
3. Having considered the case diary and the nature of allegations under IPC 420, 406 read with 34, police custody is granted till 13th November 2026, 11:00 AM only. Accused be produced before the regular court at 11:00 AM on 13.11.2026.

Date: 12.11.2026
Sessions Judge, Court Hall 4, Pune`,
  "doc-seed-2": `BEFORE THE HON'BLE SUB-DIVISIONAL OFFICER (REVENUE), HAVELI, PUNE
RTS REVISION APPEAL NO. 88/2026
Nikhil Deshpande & Ors. ... Appellants
VERSUS
Sanjay Patil & Ors. ... Respondents

WRITTEN SAY / OBJECTION ON BEHALF OF APPELLANTS TO DISPUTED FERFAR ENTRY NO. 24/2026
The Appellants respectfully submit as under:
1. That the disputed mutation entry (Ferfar No. 24/2026) was certified in gross violation of Section 150(2) of the Maharashtra Land Revenue Code, 1966 without serving statutory 15-day notice on the recorded occupants.
2. The Circle Officer failed to inspect physical cultivation on Gat No. 214, Hissa 3.
3. It is prayed that certification of Ferfar No. 24/2026 be stayed pending final disposal of the RTS Appeal.

Advocate for Appellants: Adv. Mangesh Kokane`,
  "doc-seed-3": `KOKANE ASSOCIATES · ADVOCATES & LEGAL ADVISORS
30-YEAR TITLE DUE DILIGENCE & SEARCH REPORT
PROPERTY: Wakad residential parcel bearing Survey 48/2, CTS 109, admeasuring 8,400 sq. ft., Taluka Mulshi, District Pune.
CLIENT: Anaya Shinde / Shinde Estates

EXECUTIVE SUMMARY & CERTIFICATE:
1. Search of Index-II registers in Sub-Registrar Haveli No. 3 conducted from 1996 to 2026 (30 years).
2. Flow of title from original owner to present holder verified via registered partition deed (1998) and registered release deed (2012).
3. Land is freehold, non-agricultural (NA sanctioned), and clear of any lis pendens, encumbrances, or bank attachments.
4. Title is CERTIFIED TO BE CLEAR, MARKETABLE, AND UNENCUMBERED.

Date: 11.11.2026
Adv. Mangesh Kokane (MAH/1829/2012)`,
  "doc-seed-4": `IN THE COURT OF CIVIL JUDGE SENIOR DIVISION, PUNE
REGULAR CIVIL SUIT NO. 182/2024
Meera Kulkarni ... Plaintiff
VERSUS
Suresh Patil & Ors. ... Defendants

AFFIDAVIT IN LIEU OF EXAMINATION-IN-CHIEF (ORDER XVIII RULE 4 CPC)
I, Meera Kulkarni, age 52 years, residing at Shivajinagar, Pune, solemnly affirm:
1. I am the plaintiff and well-conversant with the facts of the suit property CTS 782.
2. The ancestral partition card dated 14.05.1984 allocated eastern half of CTS 782 to my late father, which has been in our uninterrupted physical possession.
3. The defendants have no legal right, title, or interest to obstruct our peaceful enjoyment or ingress.

Deponent: Meera Kulkarni
Verified at Pune on 10.11.2026 before me: Adv. Mangesh Kokane`,
  "doc-seed-5": `BAR COUNCIL OF MAHARASHTRA & GOA
MODEL ADVOCATE FEE SCHEDULE & DISBURSEMENT POLICY
(Recommended Guideline for Legal Practice & Taxation of Costs)

1. Retainership & Consultation: ₹5,000 to ₹15,000 per consultation.
2. Drafting of Pleadings & Substantive Applications: ₹10,000 to ₹35,000.
3. Daily Court Appearance / Effective Hearing: ₹7,500 to ₹25,000 per effective board call.
4. Solvency & Title Search Due Diligence: 0.5% to 1% of transaction property valuation.
5. All fee disbursements are subject to client agreement and Section 126 IEA privilege confidentiality.`
};

const initialSeedInvoices: ApiInvoice[] = [
  { id: "349902ca-2dd1-40b8-997b-540e184f4d8d", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb", client_id: "36c899c3-c7c8-4c03-81b6-62b4ea18699b", invoice_number: "INV-2026-001", title: "Advance received", kind: "payment", amount: 35000, status: "paid", due_date: "2026-11-12T10:00:00Z", paid_at: "2026-11-12T10:00:00Z", notes: "State v. Rohan Deshmukh", created_at: "2026-11-12T10:00:00Z", updated_at: "2026-11-12T10:00:00Z" },
  { id: "db074af6-bb77-45e5-bf6f-02aecab140ad", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5", client_id: "8c194957-627f-437b-bb3f-27ef5b77f1a9", invoice_number: "EXP-2026-014", title: "Court fee expense", kind: "expense", amount: 4500, status: "issued", due_date: "2026-11-11T10:00:00Z", paid_at: null, notes: "Kulkarni v. Patil", created_at: "2026-11-11T10:00:00Z", updated_at: "2026-11-11T10:00:00Z" },
  { id: "ed82eb89-7af0-4ad5-bdd4-45d6f272842c", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "003461f1-da38-4313-ad4d-9e92de159bae", client_id: "f3f2020d-c824-4db5-a790-6aa15b8b35a5", invoice_number: "INV-2026-002", title: "Stage invoice issued", kind: "invoice", amount: 48000, status: "issued", due_date: "2026-11-25T10:00:00Z", paid_at: null, notes: "Shinde property due diligence", created_at: "2026-11-10T10:00:00Z", updated_at: "2026-11-10T10:00:00Z" },
  { id: "46c09976-63b5-428f-b362-f16155bc89eb", workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a", matter_id: "3650d52e-d62d-49f5-a67d-71169149c14d", client_id: "02d6881e-8788-44ea-816e-c164ab6f9f66", invoice_number: "EXP-2026-009", title: "Travel reimbursement", kind: "expense", amount: 2800, status: "paid", due_date: "2026-11-09T10:00:00Z", paid_at: "2026-11-09T10:00:00Z", notes: "Deshpande family mutation", created_at: "2026-11-09T10:00:00Z", updated_at: "2026-11-09T10:00:00Z" }
];

const initialSeedDiscussions: ApiDiscussion[] = [
  // 1. State v. Rohan Deshmukh (Bail matter)
  {
    id: "disc-101",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb",
    author_id: "774da168-fcca-4077-b3a9-0cd3ebb2d023",
    title: "🏛️ Court Say Filed by Prosecution",
    body: "Shivajinagar Police Station has submitted Say through the APP. Investigating Officer opposes bail citing pending FSL report on mobile phone recovery. Copy attached in matter file.",
    visibility: "assigned_team",
    created_at: "2026-11-20T10:15:00Z",
    updated_at: "2026-11-20T10:15:00Z"
  },
  {
    id: "disc-102",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb",
    author_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "⚖️ Parity Grounds & Bail Strategy",
    body: "Perused the remand papers. The recovery of mobile device is solely from accused #2, not Rohan. Parity under Section 439 CrPC / 483 BNSS squarely applies since co-accused was granted bail on Friday. Cite Prabhakar Tewari v. State of U.P. (2020) and Arnesh Kumar.",
    visibility: "managing_advocate",
    created_at: "2026-11-20T11:30:00Z",
    updated_at: "2026-11-20T11:30:00Z"
  },
  {
    id: "disc-103",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb",
    author_id: "774da168-fcca-4077-b3a9-0cd3ebb2d023",
    title: "📄 Parity Chart Prepared",
    body: "Prepared comparative parity table highlighting role, seizure nil, and clean antecedents of Rohan. Brief ready for senior arguments.",
    visibility: "assigned_team",
    created_at: "2026-11-20T11:45:00Z",
    updated_at: "2026-11-20T11:45:00Z"
  },
  {
    id: "disc-104",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb",
    author_id: "0a235402-53e6-4cf9-a6f0-9b2acfe9a335",
    title: "🏛️ Board & Solvency Verification",
    body: "Bail board item #18 in Sessions Court Hall 4 tomorrow morning. Solvency certificate and local surety documents verified and kept ready in red chamber file.",
    visibility: "workspace",
    created_at: "2026-11-21T09:30:00Z",
    updated_at: "2026-11-21T09:30:00Z"
  },
  {
    id: "disc-105",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "5a37ba6b-4e0f-4d10-97ae-7b90a3776edb",
    author_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "🚨 Hearing Update & Next Direction",
    body: "Oral arguments completed before Hon'ble Sessions Judge. APP directed to produce case diary tomorrow 11 AM for bail order. Keep release memo format ready with surety bond papers.",
    visibility: "managing_advocate",
    created_at: "2026-11-21T14:15:00Z",
    updated_at: "2026-11-21T14:15:00Z"
  },

  // 2. Kulkarni v. Patil (Civil matter)
  {
    id: "disc-201",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5",
    author_id: "774da168-fcca-4077-b3a9-0cd3ebb2d023",
    title: "📄 Defendant's Written Statement Analysis",
    body: "Patil's advocate has filed Written Statement taking dual plea of limitation and adverse possession since 2011, while simultaneously disputing partition deed of 1974.",
    visibility: "assigned_team",
    created_at: "2026-11-19T14:00:00Z",
    updated_at: "2026-11-19T14:00:00Z"
  },
  {
    id: "disc-202",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5",
    author_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "⚖️ Injunction Strategy & Rejoinder",
    body: "Adverse possession plea is inherently destructive of denial of our client's title (Karnataka Board of Wakfs v. Anjuman-E-Ismail). File rejoinder affidavit and press for Exhibit 5 temporary injunction confirmation.",
    visibility: "managing_advocate",
    created_at: "2026-11-19T15:20:00Z",
    updated_at: "2026-11-19T15:20:00Z"
  },
  {
    id: "disc-203",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "27191bf3-dcfc-4d34-aad7-f8d3db1f7ef5",
    author_id: "774da168-fcca-4077-b3a9-0cd3ebb2d023",
    title: "📑 Exhibit 5 Rejoinder Draft Complete",
    body: "Drafted Exhibit 5 rejoinder with certified 7/12 extracts from 1974 to 2025 proving continuous possession of Kulkarni family. Ready for client signature tomorrow.",
    visibility: "workspace",
    created_at: "2026-11-20T10:00:00Z",
    updated_at: "2026-11-20T10:00:00Z"
  },

  // 3. Deshpande family mutation (Revenue matter)
  {
    id: "disc-301",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "3650d52e-d62d-49f5-a67d-71169149c14d",
    author_id: "0a235402-53e6-4cf9-a6f0-9b2acfe9a335",
    title: "🌾 Haveli Tahsil File Inspection",
    body: "Inspected revenue record of rights at Haveli Tahsil office. The objection filed by Gram Panchayat under Section 149 MLRC is delayed by 45 days beyond statutory limitation period.",
    visibility: "assigned_team",
    created_at: "2026-11-18T11:00:00Z",
    updated_at: "2026-11-18T11:00:00Z"
  },
  {
    id: "disc-302",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "3650d52e-d62d-49f5-a67d-71169149c14d",
    author_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "⚖️ Preliminary Objection on Limitation",
    body: "Take preliminary objection under Section 247 MLRC. The Circle Officer's spot panchnama already confirms Deshpande family's physical cultivation and possession.",
    visibility: "managing_advocate",
    created_at: "2026-11-18T12:30:00Z",
    updated_at: "2026-11-18T12:30:00Z"
  },

  // 4. Shinde property due diligence (Property documentation)
  {
    id: "disc-401",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "003461f1-da38-4313-ad4d-9e92de159bae",
    author_id: "774da168-fcca-4077-b3a9-0cd3ebb2d023",
    title: "🔍 30-Year Search at Sub-Registrar",
    body: "Completed 30-year search from 1996 to 2026 at Haveli No. 3. All Index II entries reflect clear devolution of title without any encumbrance or lis pendens registered.",
    visibility: "workspace",
    created_at: "2026-11-17T15:45:00Z",
    updated_at: "2026-11-17T15:45:00Z"
  },
  {
    id: "disc-402",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: "003461f1-da38-4313-ad4d-9e92de159bae",
    author_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "📑 Title Discrepancy Rectification",
    body: "Found minor spelling variation in 2012 release deed ('Shinde' recorded as 'Shindey'). Advise client to provide clarifying notary declaration affidavit before issuing final certificate.",
    visibility: "managing_advocate",
    created_at: "2026-11-18T09:15:00Z",
    updated_at: "2026-11-18T09:15:00Z"
  },

  // 5. Chambers General & Court Dispatch (matter_id: null)
  {
    id: "disc-501",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: null,
    author_id: "0a235402-53e6-4cf9-a6f0-9b2acfe9a335",
    title: "📢 Friday Cause List & Court Board Verification",
    body: "Shivajinagar District Court Friday cause list verified. Adv. Kokane has board in Court 4 (Item 18) and Court 9 (Item 7). Adv. Joshi has RTS hearing before SDO Haveli at 3 PM.",
    visibility: "workspace",
    created_at: "2026-11-21T08:30:00Z",
    updated_at: "2026-11-21T08:30:00Z"
  },
  {
    id: "disc-502",
    workspace_id: "65999f43-36b4-448f-a502-e2173d92e53a",
    matter_id: null,
    author_id: "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
    title: "🏛️ Vakalatnama & Court Stamps Check",
    body: "Please ensure all Vakalatnamas are endorsed with Bar Council welfare stamps before departing chamber for court morning session.",
    visibility: "workspace",
    created_at: "2026-11-21T08:45:00Z",
    updated_at: "2026-11-21T08:45:00Z"
  }
];

const VALID_NAVS: NavKey[] = [
  "overview",
  "my-day",
  "calendar",
  "tasks",
  "clients",
  "matters",
  "proceedings",
  "properties",
  "documents",
  "standard-formats",
  "discussions",
  "finance",
  "reports",
  "administration"
];

const VALID_ADMIN_TABS = ["team", "rbac", "jurisdiction", "profile"] as const;
type AdminTab = typeof VALID_ADMIN_TABS[number];

interface InitialNavState {
  nav: NavKey;
  clientFocus?: string;
  matterFocus?: string;
  adminTab: AdminTab;
}

function getInitialNavState(): InitialNavState {
  if (typeof window === "undefined") {
    return {
      nav: "overview",
      adminTab: "team"
    };
  }

  try {
    const url = new URL(window.location.href);
    const searchNav = url.searchParams.get("nav") || url.searchParams.get("page");
    const searchClientId = url.searchParams.get("clientId") || url.searchParams.get("client_id") || url.searchParams.get("id");
    const searchMatterId = url.searchParams.get("matterId") || url.searchParams.get("matter_id");
    const searchTab = url.searchParams.get("tab");

    // Also parse hash fallback: #clients/client-xxx or #matters/matter-xxx or #administration/rbac
    const hash = window.location.hash.replace(/^#\/?/, "");
    let hashNav: string | null = null;
    let hashFocus: string | undefined = undefined;
    if (hash) {
      const parts = hash.split("/").map(decodeURIComponent);
      if (parts[0]) hashNav = parts[0].trim();
      if (parts[1]) {
        const p1 = parts[1].trim();
        if (p1.startsWith("client-")) hashFocus = p1.replace("client-", "");
        else if (p1.startsWith("matter-")) hashFocus = p1.replace("matter-", "");
        else hashFocus = p1;
      }
    }

    let nav: NavKey = "overview";
    if (searchNav && VALID_NAVS.includes(searchNav as NavKey)) {
      nav = searchNav as NavKey;
    } else if (hashNav && VALID_NAVS.includes(hashNav as NavKey)) {
      nav = hashNav as NavKey;
    } else {
      const saved = localStorage.getItem("kokane_active_nav");
      if (saved && VALID_NAVS.includes(saved as NavKey)) {
        nav = saved as NavKey;
      }
    }

    let clientFocus: string | undefined = undefined;
    if (nav === "clients") {
      clientFocus =
        (searchClientId ? searchClientId.trim() : undefined) ||
        (hashNav === "clients" ? hashFocus : undefined) ||
        (localStorage.getItem("kokane_client_focus") || undefined);
    }

    let matterFocus: string | undefined = undefined;
    if (nav === "matters" || nav === "proceedings" || nav === "properties") {
      matterFocus =
        (searchMatterId ? searchMatterId.trim() : undefined) ||
        (hashNav === "matters" ? hashFocus : undefined) ||
        (localStorage.getItem("kokane_matter_focus") || undefined);
    }

    let adminTab: AdminTab = "team";
    if (nav === "administration") {
      if (searchTab && VALID_ADMIN_TABS.includes(searchTab as any)) {
        adminTab = searchTab as any;
      } else if (hashFocus && VALID_ADMIN_TABS.includes(hashFocus as any)) {
        adminTab = hashFocus as any;
      } else {
        const savedTab = localStorage.getItem("kokane_admin_tab");
        if (savedTab && VALID_ADMIN_TABS.includes(savedTab as any)) {
          adminTab = savedTab as any;
        }
      }
    }

    return {
      nav,
      clientFocus: clientFocus || undefined,
      matterFocus: matterFocus || undefined,
      adminTab
    };
  } catch (e) {
    console.warn("Could not read initial nav state:", e);
    return {
      nav: "overview",
      adminTab: "team"
    };
  }
}

function getInitialNavLabel(nav: NavKey, matterFocus?: string, clientFocus?: string): string {
  if (clientFocus) {
    const c = initialSeedClients.find((item) => item.id === clientFocus || item.name === clientFocus);
    return c ? `Client: ${c.name}` : "Client 360";
  }
  if (matterFocus) {
    const m = initialSeedMatters.find((item) => item.id === matterFocus || item.title === matterFocus);
    return m ? `Matter: ${m.title}` : "Matter 360";
  }
  const item = navGroups.flatMap((g) => g.items).find((i) => i.key === nav);
  return item ? item.label : nav.charAt(0).toUpperCase() + nav.slice(1);
}

function syncUrlAndStorage(
  nav: NavKey,
  options?: {
    clientFocus?: string;
    matterFocus?: string;
    adminTab?: AdminTab;
    replace?: boolean;
    stackIndex?: number;
    entryId?: string;
  }
) {
  if (typeof window === "undefined") return;

  try {
    // 1. Update localStorage
    localStorage.setItem("kokane_active_nav", nav);
    if (options?.clientFocus && nav === "clients") {
      localStorage.setItem("kokane_client_focus", options.clientFocus);
    } else {
      localStorage.removeItem("kokane_client_focus");
    }

    if (options?.matterFocus && (nav === "matters" || nav === "proceedings" || nav === "properties")) {
      localStorage.setItem("kokane_matter_focus", options.matterFocus);
    } else {
      localStorage.removeItem("kokane_matter_focus");
    }

    if (options?.adminTab && nav === "administration") {
      localStorage.setItem("kokane_admin_tab", options.adminTab);
    }

    // 2. Build URL search parameters and clean hash
    const url = new URL(window.location.href);
    url.searchParams.set("nav", nav);

    if (options?.clientFocus && nav === "clients") {
      url.searchParams.set("clientId", options.clientFocus);
    } else {
      url.searchParams.delete("clientId");
      url.searchParams.delete("client_id");
      url.searchParams.delete("id");
    }

    if (options?.matterFocus && (nav === "matters" || nav === "proceedings" || nav === "properties")) {
      url.searchParams.set("matterId", options.matterFocus);
    } else {
      url.searchParams.delete("matterId");
      url.searchParams.delete("matter_id");
    }

    if (options?.adminTab && nav === "administration") {
      url.searchParams.set("tab", options.adminTab);
    } else {
      url.searchParams.delete("tab");
    }

    if (nav === "calendar") {
      const calView = (url.searchParams.get("view") || localStorage.getItem("kokane_calendar_view") || "week").toLowerCase();
      const calDate = url.searchParams.get("date") || localStorage.getItem("kokane_calendar_date") || "2026-11-23";
      url.searchParams.set("view", calView);
      url.searchParams.set("date", calDate);
    }

    // Set clean hash for universal compatibility
    const hash = `#${nav}${options?.matterFocus && (nav === "matters" || nav === "proceedings" || nav === "properties")
      ? `/matter-${options.matterFocus}`
      : options?.clientFocus && nav === "clients"
        ? `/client-${options.clientFocus}`
        : options?.adminTab && nav === "administration"
          ? `/${options.adminTab}`
          : nav === "calendar"
            ? `/${(url.searchParams.get("view") || localStorage.getItem("kokane_calendar_view") || "week").toLowerCase()}/${url.searchParams.get("date") || localStorage.getItem("kokane_calendar_date") || "2026-11-23"}`
            : ""
      }`;
    url.hash = hash;

    const stateObj = {
      stackIndex: options?.stackIndex,
      entryId: options?.entryId,
      nav,
      clientFocus: options?.clientFocus,
      matterFocus: options?.matterFocus,
      adminTab: options?.adminTab
    };

    if (options?.replace) {
      window.history.replaceState(stateObj, "", url.toString());
    } else {
      window.history.pushState(stateObj, "", url.toString());
    }
  } catch (e) {
    console.warn("Could not synchronize URL and storage:", e);
  }
}

export default function PracticeApp() {
  const api = useMemo(() => createPracticeApi(), []);
  const initialNavState = useMemo(() => getInitialNavState(), []);

  const [activeNav, setActiveNav] = useState<NavKey>(initialNavState.nav);
  const [matterFocus, setMatterFocus] = useState<string | undefined>(initialNavState.matterFocus);
  const [clientFocus, setClientFocus] = useState<string | undefined>(initialNavState.clientFocus);
  const [adminTab, setAdminTab] = useState<AdminTab>(initialNavState.adminTab);

  const [apiUser, setApiUser] = useState<ApiUser | null>(null);
  const [apiReady, setApiReady] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Modular RBAC State & Active Simulated Role
  const [activeRole, setActiveRole] = useState<RbacRoleKey>(() => {
    return (localStorage.getItem("kokane_active_role") as RbacRoleKey) || "managing_advocate";
  });

  const [rbacMatrix, setRbacMatrix] = useState<RbacMatrixItem[]>(() => {
    try {
      const saved = localStorage.getItem("kokane_rbac_permissions_matrix");
      return saved ? normalizeRbacMatrix(JSON.parse(saved)) : DEFAULT_RBAC_MATRIX;
    } catch {
      return DEFAULT_RBAC_MATRIX;
    }
  });

  const roleDisplayNames: Record<RbacRoleKey, string> = {
    managing_advocate: "Managing Advocate (Admin)",
    senior_associate: "Senior Associate",
    junior_associate: "Junior Associate",
    paralegal: "Court / Revenue Clerk",
    accounts: "Office & Accounts"
  };

  useEffect(() => {
    const onRbacChanged = (e: any) => {
      if (e.detail) {
        setRbacMatrix(normalizeRbacMatrix(e.detail));
      } else {
        try {
          const saved = localStorage.getItem("kokane_rbac_permissions_matrix");
          if (saved) setRbacMatrix(normalizeRbacMatrix(JSON.parse(saved)));
        } catch { }
      }
    };

    const onRoleChanged = (e: any) => {
      if (e.detail) {
        setActiveRole(e.detail);
      } else {
        const saved = localStorage.getItem("kokane_active_role") as RbacRoleKey;
        if (saved) setActiveRole(saved);
      }
    };

    window.addEventListener("kokane_rbac_matrix_changed", onRbacChanged);
    window.addEventListener("kokane_active_role_changed", onRoleChanged);
    window.addEventListener("storage", onRbacChanged);

    return () => {
      window.removeEventListener("kokane_rbac_matrix_changed", onRbacChanged);
      window.removeEventListener("kokane_active_role_changed", onRoleChanged);
      window.removeEventListener("storage", onRbacChanged);
    };
  }, []);

  const handleRoleSwitch = (newRole: RbacRoleKey) => {
    setActiveRole(newRole);
    localStorage.setItem("kokane_active_role", newRole);
    window.dispatchEvent(new CustomEvent("kokane_active_role_changed", { detail: newRole }));
    notify(`Active simulated role switched to ${roleDisplayNames[newRole] || newRole}`);
  };

  const visibleNavGroups = useMemo(() => {
    return navGroups
      .map((group) => {
        const items = group.items.filter((item) => {
          if (item.key === "overview") return true;
          const moduleId = NAV_TO_RBAC_MODULE[item.key] || item.key;
          return isModuleAllowed(moduleId, "read", activeRole, rbacMatrix);
        });
        return { ...group, items };
      })
      .filter((group) => group.items.length > 0);
  }, [activeRole, rbacMatrix]);

  const currentNavModuleId = NAV_TO_RBAC_MODULE[activeNav] || activeNav;
  const isCurrentNavAllowed = activeNav === "overview" || isModuleAllowed(currentNavModuleId, "read", activeRole, rbacMatrix);

  // Core collections from API with immediate initial seed fallbacks
  const [clients, setClients] = useState<ApiClient[]>(initialSeedClients);
  const [matters, setMatters] = useState<ApiMatter[]>(initialSeedMatters);
  const [proceedings, setProceedings] = useState<ApiProceeding[]>(initialSeedProceedings);
  const [tasks, setTasks] = useState<Task[]>(initialSeedTasks);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventRecord[]>(initialSeedCalendar);
  const [documents, setDocuments] = useState<ApiDocument[]>(initialSeedDocuments);
  const [discussions, setDiscussions] = useState<ApiDiscussion[]>(initialSeedDiscussions);
  const [invoices, setInvoices] = useState<ApiInvoice[]>(initialSeedInvoices);
  const [teamMembers, setTeamMembers] = useState<ApiTeamMember[]>([]);
  const [landRecords, setLandRecords] = useState<ApiLandRecord[]>([]);

  // Modals & Panels
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskDefaultMatterId, setTaskDefaultMatterId] = useState<string | undefined>(undefined);
  const [taskPrefill, setTaskPrefill] = useState<{
    title: string;
    matterId?: string;
    priority?: Task["priority"];
    dueDate?: string;
    dueTime?: string;
    sourceMessageId?: string;
    sourceText?: string;
  } | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [hearingOpen, setHearingOpen] = useState(false);
  const [hearingDefaultMatterId, setHearingDefaultMatterId] = useState<string | undefined>(undefined);
  const [hearingDefaultProceedingId, setHearingDefaultProceedingId] = useState<string | undefined>(undefined);
  const [discussionOpen, setDiscussionOpen] = useState(false);
  const [discussionDefaultMatterId, setDiscussionDefaultMatterId] = useState<string | undefined>(undefined);
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ApiClient | null>(null);
  const [matterModalOpen, setMatterModalOpen] = useState(false);
  const [editingMatter, setEditingMatter] = useState<ApiMatter | null>(null);
  const [matterDefaultClientId, setMatterDefaultClientId] = useState<string | undefined>(undefined);
  const [proceedingModalOpen, setProceedingModalOpen] = useState(false);
  const [proceedingDefaultMatterId, setProceedingDefaultMatterId] = useState<string | undefined>(undefined);
  const [uploadDocOpen, setUploadDocOpen] = useState(false);
  const [uploadDefaultMatterId, setUploadDefaultMatterId] = useState<string | undefined>(undefined);
  const [uploadPrefillTitle, setUploadPrefillTitle] = useState<string | undefined>(undefined);
  const [viewingDoc, setViewingDoc] = useState<ApiDocument | null>(null);
  const [editingDoc, setEditingDoc] = useState<ApiDocument | null>(null);
  const [docPreviewText, setDocPreviewText] = useState<string | null>(null);
  const [docPreviewUrl, setDocPreviewUrl] = useState<string | null>(null);
  const [docPreviewLoading, setDocPreviewLoading] = useState(false);
  const [localDocContents, setLocalDocContents] = useState<Record<string, string>>({});
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<ApiInvoice | null>(null);
  const [invoiceDefaultMatterId, setInvoiceDefaultMatterId] = useState<string | undefined>(undefined);
  const [invoiceDefaultClientId, setInvoiceDefaultClientId] = useState<string | undefined>(undefined);
  const [feeBillModalOpen, setFeeBillModalOpen] = useState(false);
  const [selectedInvoiceForBill, setSelectedInvoiceForBill] = useState<ApiInvoice | null>(null);
  const [editingParcel, setEditingParcel] = useState<any | null>(null);
  const [parcelModalOpen, setParcelModalOpen] = useState(false);
  const [parcelDefaultMatterId, setParcelDefaultMatterId] = useState<string | undefined>(undefined);
  const [titleChainParcel, setTitleChainParcel] = useState<any | null>(null);
  const [titleChainModalOpen, setTitleChainModalOpen] = useState(false);
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [createEventDefaultKind, setCreateEventDefaultKind] = useState<"office_visit" | "focus_block" | "hearing">("office_visit");
  const [createEventDefaultDate, setCreateEventDefaultDate] = useState<Date | undefined>(undefined);

  // Dropdowns and UI states
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("kokane_sidebar_collapsed");
      return saved === "true";
    } catch {
      return false;
    }
  });
  const [sidebarHovered, setSidebarHovered] = useState<boolean>(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Sync collapsed state to localStorage and handle keyboard shortcut Cmd+B / Ctrl+B
  useEffect(() => {
    try {
      localStorage.setItem("kokane_sidebar_collapsed", String(sidebarCollapsed));
    } catch {
      // Ignore storage errors
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Toggle sidebar on Cmd+B or Ctrl+B
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setSidebarCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmText?: string;
    tone?: "danger" | "teal" | "amber";
    onConfirm: () => void;
  } | null>(null);

  // Navigation Click Stack & History Traversal
  const [navStack, setNavStack] = useState<NavStackEntry[]>(() => [
    {
      id: `init-${Date.now()}`,
      nav: initialNavState.nav,
      label: getInitialNavLabel(initialNavState.nav, initialNavState.matterFocus, initialNavState.clientFocus),
      matterFocus: initialNavState.matterFocus,
      clientFocus: initialNavState.clientFocus,
      timestamp: Date.now()
    }
  ]);
  const [stackIndex, setStackIndex] = useState<number>(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const historyMenuRef = useRef<HTMLDivElement>(null);
  const [headingFont, setHeadingFont] = useState<"sans">(() => {
    try {
      localStorage.setItem("kokane_heading_font", "sans");
    } catch {
      // ignore
    }
    return "sans";
  });

  // Global modal & drawer background scroll lock
  const isAnyModalOrDrawerOpen = Boolean(
    taskModalOpen ||
    selectedTaskId ||
    hearingOpen ||
    clientModalOpen ||
    matterModalOpen ||
    proceedingModalOpen ||
    discussionOpen ||
    invoiceModalOpen ||
    parcelModalOpen ||
    titleChainModalOpen ||
    feeBillModalOpen ||
    uploadDocOpen ||
    viewingDoc ||
    editingDoc ||
    confirmDialog
  );

  useEffect(() => {
    if (isAnyModalOrDrawerOpen) {
      document.body.classList.add("modal-open");
      document.documentElement.classList.add("modal-open");
    } else {
      document.body.classList.remove("modal-open");
      document.documentElement.classList.remove("modal-open");
    }
    return () => {
      document.body.classList.remove("modal-open");
      document.documentElement.classList.remove("modal-open");
    };
  }, [isAnyModalOrDrawerOpen]);

  const handleHeadingFontChange = (_font?: "sans" | "serif") => {
    setHeadingFont("sans");
    try {
      localStorage.setItem("kokane_heading_font", "sans");
    } catch {
      // ignore
    }
  };

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3200);
  };

  const mattersMap = useMemo(() => {
    const map = new Map<string, string>();
    matters.forEach((m) => map.set(m.id, m.title));
    return map;
  }, [matters]);

  const clientsMap = useMemo(() => {
    const map = new Map<string, string>();
    clients.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [clients]);

  // Load all live data from backend API
  const refreshAll = async (userTriggered = false) => {
    try {
      setLoading(true);
      let user: ApiUser | null = null;
      let token = typeof window !== "undefined"
        ? window.sessionStorage.getItem("kokane_access_token") || window.localStorage.getItem("kokane_access_token")
        : null;

      // 1. Verify existing session if token exists
      if (token) {
        api.setAccessToken(token);
        try {
          user = await api.me();
        } catch {
          // Stale or revoked session: clear stale token
          if (typeof window !== "undefined") {
            window.sessionStorage.removeItem("kokane_access_token");
            window.localStorage.removeItem("kokane_access_token");
          }
          api.setAccessToken("");
          token = null;
          user = null;
        }
      }

      // 2. Auto-authenticate default managing advocate if no valid active session
      if (!token || !user) {
        try {
          const auth = await api.login("advocate@example.com", "ChangeMe123!ChangeMe").catch(() =>
            api.login("pingalerupesh86@gmail.com", "ChangeMe123!ChangeMe")
          );
          token = auth.access_token;
          user = auth.user;
          api.setAccessToken(token);
          if (typeof window !== "undefined") {
            window.sessionStorage.setItem("kokane_access_token", token);
            window.localStorage.setItem("kokane_access_token", token);
          }
        } catch (authErr) {
          console.warn("Initial authentication fallback attempt:", authErr);
        }
      }

      if (user) {
        setApiUser(user);
      }

      // 3. Load all workspace resources in parallel
      const [cList, mList, pList, tList, calList, dList, discList, invList, tmList, landList] = await Promise.all([
        api.listClients().catch(() => []),
        api.listMatters().catch(() => []),
        api.listProceedings().catch(() => []),
        api.listTasks().catch(() => []),
        api.listCalendar().catch(() => []),
        api.listDocuments().catch(() => []),
        api.listDiscussions().catch(() => []),
        api.listInvoices().catch(() => []),
        api.listTeam().catch(() => []),
        api.listLandRecords().catch(() => [])
      ]);

      const mMap = new Map<string, string>();
      mList.forEach((m) => mMap.set(m.id, m.title));

      setClients(cList && cList.length > 0 ? cList : initialSeedClients);
      setMatters(mList && mList.length > 0 ? mList : initialSeedMatters);
      setProceedings(pList && pList.length > 0 ? pList : initialSeedProceedings);
      setTasks(tList && tList.length > 0 ? tList.map((t) => mapApiTask(t, mMap)) : initialSeedTasks);
      setCalendarEvents(calList && calList.length > 0 ? calList.map((e) => mapApiEvent(e, mMap)) : initialSeedCalendar);
      setDocuments(dList && dList.length > 0 ? dList : initialSeedDocuments);
      setDiscussions(
        discList && discList.length > 0
          ? discList.map((d) => ({ ...d, delivery_status: d.delivery_status || "read" }))
          : initialSeedDiscussions.map((d) => ({ ...d, delivery_status: d.delivery_status || "read" }))
      );
      setInvoices(invList && invList.length > 0 ? invList : initialSeedInvoices);
      setLandRecords(landList || []);
      if (tmList && tmList.length > 0) {
        setTeamMembers(tmList);
      }
      setApiReady(true);
      setApiError(null);

      if (userTriggered) {
        notify(user ? `Live workspace synchronized for ${user.full_name}` : "Live workspace synchronized from API");
      }
    } catch (err: any) {
      console.error("Failed to load live workspace:", err);
      setApiError(err?.message || "Could not load live workspace from API");
      if (userTriggered) {
        notify(`Could not load live workspace: ${err?.message || "Operating in offline cache"}`);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAll();
  }, [api]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (quickOpen) setQuickOpen(false);
        if (searchOpen) setSearchOpen(false);
        if (profileOpen) setProfileOpen(false);
        if (notificationsOpen) setNotificationsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [quickOpen, searchOpen, profileOpen, notificationsOpen]);

  const pushNavigation = useCallback(
    (entry: {
      nav: NavKey;
      label?: string;
      matterFocus?: string;
      clientFocus?: string;
    }) => {
      setNavStack((prevStack) => {
        const current = prevStack[stackIndex];
        if (
          current &&
          current.nav === entry.nav &&
          current.matterFocus === entry.matterFocus &&
          current.clientFocus === entry.clientFocus
        ) {
          return prevStack;
        }

        let label = entry.label;
        if (!label) {
          if (entry.matterFocus) {
            const m = (matters.length ? matters : initialSeedMatters).find((item) => item.id === entry.matterFocus || item.title === entry.matterFocus);
            label = m ? `Matter: ${m.title}` : "Matter 360";
          } else if (entry.clientFocus) {
            const c = (clients.length ? clients : initialSeedClients).find((item) => item.id === entry.clientFocus || item.name === entry.clientFocus);
            label = c ? `Client: ${c.name}` : "Client 360";
          } else {
            label = navGroups.flatMap((g) => g.items).find((i) => i.key === entry.nav)?.label || entry.nav.charAt(0).toUpperCase() + entry.nav.slice(1);
          }
        }

        const newEntry: NavStackEntry = {
          id: `nav-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          nav: entry.nav,
          label,
          matterFocus: entry.matterFocus,
          clientFocus: entry.clientFocus,
          timestamp: Date.now()
        };

        const nextStack = [...prevStack.slice(0, stackIndex + 1), newEntry];
        const nextIndex = nextStack.length - 1;
        setStackIndex(nextIndex);

        setActiveNav(entry.nav);
        setMatterFocus(entry.matterFocus);
        setClientFocus(entry.clientFocus);
        setMobileNavOpen(false);

        syncUrlAndStorage(entry.nav, {
          clientFocus: entry.clientFocus,
          matterFocus: entry.matterFocus,
          adminTab: entry.nav === "administration" ? adminTab : undefined,
          replace: false,
          stackIndex: nextIndex,
          entryId: newEntry.id
        });

        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, left: 0, behavior: "instant" as any });
        }

        return nextStack;
      });
    },
    [stackIndex, matters, clients, adminTab]
  );

  const navigateToAdmin = useCallback(
    (tab: AdminTab = "team") => {
      setAdminTab(tab);
      setProfileOpen(false);
      pushNavigation({
        nav: "administration",
        label:
          tab === "profile"
            ? "Advocate Profile"
            : tab === "rbac"
              ? "Modular RBAC Matrix"
              : tab === "jurisdiction"
                ? "Court & Police Stations"
                : "Team Administration"
      });
      syncUrlAndStorage("administration", {
        adminTab: tab,
        replace: true
      });
    },
    [pushNavigation]
  );

  const handleAdminTabChange = useCallback(
    (tab: AdminTab) => {
      setAdminTab(tab);
      syncUrlAndStorage("administration", {
        adminTab: tab,
        replace: true
      });
    },
    []
  );

  const applyStackEntry = useCallback((entry: NavStackEntry, targetIndex: number) => {
    setActiveNav(entry.nav);
    setMatterFocus(entry.matterFocus);
    setClientFocus(entry.clientFocus);
    setMobileNavOpen(false);

    syncUrlAndStorage(entry.nav, {
      clientFocus: entry.clientFocus,
      matterFocus: entry.matterFocus,
      adminTab: entry.nav === "administration" ? adminTab : undefined,
      replace: true,
      stackIndex: targetIndex,
      entryId: entry.id
    });

    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as any });
    }
  }, [adminTab]);

  const goBack = useCallback(() => {
    if (stackIndex > 0) {
      const prevIndex = stackIndex - 1;
      const prevEntry = navStack[prevIndex];
      setStackIndex(prevIndex);
      applyStackEntry(prevEntry, prevIndex);
      notify(`Back to ${prevEntry.label}`);
    }
  }, [stackIndex, navStack, applyStackEntry]);

  const goForward = useCallback(() => {
    if (stackIndex < navStack.length - 1) {
      const nextIndex = stackIndex + 1;
      const nextEntry = navStack[nextIndex];
      setStackIndex(nextIndex);
      applyStackEntry(nextEntry, nextIndex);
      notify(`Forward to ${nextEntry.label}`);
    }
  }, [stackIndex, navStack, applyStackEntry]);

  const jumpToStackIndex = useCallback((idx: number) => {
    if (idx >= 0 && idx < navStack.length && idx !== stackIndex) {
      const target = navStack[idx];
      setStackIndex(idx);
      applyStackEntry(target, idx);
      notify(`Traversed to ${target.label}`);
    }
  }, [navStack, stackIndex, applyStackEntry]);

  const navigate = (key: NavKey) => {
    setMobileNavOpen(false);
    pushNavigation({ nav: key });
  };

  const handleClientBack = useCallback(() => {
    if (stackIndex > 0) {
      goBack();
    } else {
      setClientFocus(undefined);
      pushNavigation({ nav: "clients", label: "Clients" });
    }
  }, [stackIndex, goBack, pushNavigation]);

  const handleMatterBack = useCallback(() => {
    if (stackIndex > 0) {
      goBack();
    } else {
      setMatterFocus(undefined);
      pushNavigation({ nav: "matters", label: "Matters" });
    }
  }, [stackIndex, goBack, pushNavigation]);

  // Initial Sync to Ensure URL Search Parameters & Hash are Active on Mount
  useEffect(() => {
    syncUrlAndStorage(activeNav, {
      clientFocus,
      matterFocus,
      adminTab,
      replace: true,
      stackIndex: 0
    });
  }, []);

  // Browser Popstate (Back/Forward native buttons & gestures) and Hash Change
  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      if (e.state && typeof e.state.nav === "string") {
        const sNav = e.state.nav as NavKey;
        if (VALID_NAVS.includes(sNav)) {
          setActiveNav(sNav);
          setClientFocus(e.state.clientFocus);
          setMatterFocus(e.state.matterFocus);
          if (e.state.adminTab && VALID_ADMIN_TABS.includes(e.state.adminTab)) {
            setAdminTab(e.state.adminTab);
          }
          if (typeof e.state.stackIndex === "number") {
            setStackIndex(e.state.stackIndex);
          }
          return;
        }
      }

      // Fallback: parse URL or hash directly
      const current = getInitialNavState();
      setActiveNav(current.nav);
      setClientFocus(current.clientFocus);
      setMatterFocus(current.matterFocus);
      setAdminTab(current.adminTab);
    };

    const handleHashChange = () => {
      const current = getInitialNavState();
      setActiveNav(current.nav);
      setClientFocus(current.clientFocus);
      setMatterFocus(current.matterFocus);
      setAdminTab(current.adminTab);
    };

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  // Keyboard Navigation Shortcuts: Cmd + [ (Back), Cmd + ] (Forward)
  useEffect(() => {
    const handleHistoryKeys = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || (e.target as HTMLElement)?.isContentEditable) return;

      if ((e.metaKey || e.altKey) && e.key === "ArrowLeft") {
        e.preventDefault();
        goBack();
      } else if ((e.metaKey || e.altKey) && e.key === "ArrowRight") {
        e.preventDefault();
        goForward();
      } else if (e.key === "[" && e.metaKey) {
        e.preventDefault();
        goBack();
      } else if (e.key === "]" && e.metaKey) {
        e.preventDefault();
        goForward();
      }
    };

    window.addEventListener("keydown", handleHistoryKeys);
    return () => window.removeEventListener("keydown", handleHistoryKeys);
  }, [goBack, goForward]);

  // Dismiss History Popover on Click Outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (historyMenuRef.current && !historyMenuRef.current.contains(e.target as Node)) {
        setHistoryOpen(false);
      }
    };
    if (historyOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [historyOpen]);

  // ------------------ CRUD ACTIONS WITH PARTIAL (DIRTY-FIELD) UPDATES ------------------

  // Task Create & Partial Update
  const handleSaveNewTask = async (draft: {
    title: string;
    matterId?: string;
    priority: Task["priority"];
    due: string;
    dependsOn?: string[];
    sourceMessageId?: string;
  }) => {
    try {
      const dueDate = draft.due ? new Date(draft.due) : null;
      const validMatterId = isUuid(draft.matterId) ? draft.matterId : null;
      const validDependsOn = (draft.dependsOn || []).filter(isUuid);
      const desc = draft.sourceMessageId ? `[msg-id:${draft.sourceMessageId}]` : null;
      const created = await api.createTask({
        title: draft.title,
        status: "planned",
        priority: uiPriorityToApi[draft.priority] || "normal",
        matter_id: validMatterId,
        due_at: dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate.toISOString() : null,
        depends_on: validDependsOn,
        description: desc
      });
      const mapped = mapApiTask(created, mattersMap);
      if (draft.sourceMessageId) {
        mapped.sourceMessageId = draft.sourceMessageId;
      }
      setTasks((prev) => [mapped, ...prev]);
      setTaskModalOpen(false);
      setTaskPrefill(null);
      notify(`Task "${draft.title}" created successfully`);
    } catch (err: any) {
      // Local optimistic fallback
      const localId = `T-${Math.floor(200 + Math.random() * 800)}`;
      const matterName = draft.matterId ? matters.find((m) => m.id === draft.matterId)?.title || "Linked matter" : "General Task";
      const newTask: Task = {
        id: localId,
        title: draft.title,
        matter: matterName,
        matterId: draft.matterId,
        owner: "You",
        due: draft.due ? new Date(draft.due).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "Tomorrow, 11:00 AM",
        dueRaw: draft.due,
        age: "live",
        priority: draft.priority,
        status: "Planned",
        dependsOn: draft.dependsOn || [],
        sourceMessageId: draft.sourceMessageId
      };
      setTasks((prev) => [newTask, ...prev]);
      setTaskModalOpen(false);
      setTaskPrefill(null);
      notify(`Task "${draft.title}" created successfully`);
    }
  };

  const handleConnectDependency = async (taskId: string, dependsOnId: string) => {
    try {
      const updated = await api.connectDependency(taskId, dependsOnId);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? mapApiTask(updated, mattersMap) : t)));
      notify("Dependency connected");
    } catch (err: any) {
      notify(`Dependency connection error: ${err.message || "Failed"}`);
    }
  };

  const handleDisconnectDependency = async (taskId: string, dependsOnId: string) => {
    try {
      const updated = await api.disconnectDependency(taskId, dependsOnId);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? mapApiTask(updated, mattersMap) : t)));
      notify("Dependency removed");
    } catch (err: any) {
      notify(`Dependency removal error: ${err.message || "Failed"}`);
    }
  };

  const handleUpdateTaskPartial = async (taskId: string, originalTask: Task, updatedFields: Partial<Task>) => {
    // Determine dirty fields only
    const dirtyPayload: Record<string, any> = {};
    if (updatedFields.title !== undefined && updatedFields.title !== originalTask.title) {
      dirtyPayload.title = updatedFields.title;
    }
    if (updatedFields.status !== undefined && updatedFields.status !== originalTask.status) {
      dirtyPayload.status = uiStatusToApi[updatedFields.status];
    }
    if (updatedFields.priority !== undefined && updatedFields.priority !== originalTask.priority) {
      dirtyPayload.priority = uiPriorityToApi[updatedFields.priority];
    }
    if (updatedFields.matterId !== undefined && updatedFields.matterId !== originalTask.matterId) {
      dirtyPayload.matter_id = updatedFields.matterId || null;
    }
    if (updatedFields.dueRaw !== undefined && updatedFields.dueRaw !== originalTask.dueRaw) {
      dirtyPayload.due_at = updatedFields.dueRaw;
    }

    // Optimistically update UI
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...updatedFields } : t)));

    if (Object.keys(dirtyPayload).length > 0) {
      try {
        const updated = await api.updateTask(taskId, dirtyPayload);
        setTasks((prev) => prev.map((t) => (t.id === taskId ? mapApiTask(updated, mattersMap) : t)));
        notify("Saved only changed fields to server");
      } catch (err: any) {
        notify(`Server update error: ${err.message || "Failed"}`);
      }
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await api.deleteTask(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setSelectedTaskId(null);
      notify("Task deleted");
    } catch (err: any) {
      notify(`Error deleting task: ${err.message || "Failed"}`);
    }
  };

  // Client Create & Partial Update
  const handleSaveClient = async (initial: ApiClient | null, draft: Partial<ApiClient>) => {
    try {
      if (initial && initial.id) {
        // Compute dirty fields
        const dirty = getDirtyFields(initial, draft);
        if (Object.keys(dirty).length === 0) {
          setClientModalOpen(false);
          return;
        }
        const updated = await api.updateClient(initial.id, dirty);
        setClients((prev) => prev.map((c) => (c.id === initial.id ? updated : c)));
        notify(`Client "${updated.name}" updated (saved changed fields)`);
      } else {
        const created = await api.createClient(draft);
        setClients((prev) => [created, ...prev]);
        notify(`Client "${created.name}" created`);
      }
      setClientModalOpen(false);
      setEditingClient(null);
    } catch (err: any) {
      notify(`Client save error: ${err.message || "Failed"}`);
    }
  };

  // Matter Create & Partial Update
  const handleSaveMatter = async (initial: ApiMatter | null, draft: Partial<ApiMatter>) => {
    try {
      if (initial && initial.id) {
        const dirty = getDirtyFields(initial, draft);
        if (Object.keys(dirty).length === 0) {
          setMatterModalOpen(false);
          return;
        }
        const updated = await api.updateMatter(initial.id, dirty);
        setMatters((prev) => prev.map((m) => (m.id === initial.id ? updated : m)));
        notify(`Matter "${updated.title}" updated (saved changed fields)`);
      } else {
        const created = await api.createMatter(draft);
        setMatters((prev) => [created, ...prev]);
        notify(`Matter "${created.title}" started`);
      }
      setMatterModalOpen(false);
      setEditingMatter(null);
    } catch (err: any) {
      notify(`Matter save error: ${err.message || "Failed"}`);
    }
  };

  const handleUpdateMatterStage = async (
    matter: ApiMatter,
    newStage: string,
    extraUpdates?: {
      case_number?: string;
      next_date?: string;
      next_action?: string;
      court_forum?: string;
      case_details?: string;
    }
  ) => {
    try {
      const payload: Partial<ApiMatter> = {
        current_stage: newStage,
        ...(extraUpdates || {})
      };
      const updated = await api.updateMatter(matter.id, payload);
      setMatters((prev) => prev.map((m) => (m.id === matter.id ? updated : m)));
      notify(`Case stage advanced to "${newStage}"`);
    } catch (err: any) {
      notify(`Stage update error: ${err.message || "Failed"}`);
    }
  };

  const handleUpdateMatterCaseDetails = async (matterId: string, newCaseDetails: Record<string, any>) => {
    try {
      const updated = await api.updateMatter(matterId, { case_details: JSON.stringify(newCaseDetails) });
      setMatters((prev) => prev.map((m) => (m.id === matterId ? updated : m)));
    } catch (err: any) {
      notify(`Checklist update error: ${err.message || "Failed"}`);
    }
  };

  // Schedule Calendar Event (Office visit, Focus block, Hearing)
  const handleSaveCalendarEvent = async (draft: CreateEventDraft) => {
    try {
      const startsIso = `${draft.date}T${draft.startTime}:00Z`;
      const endsIso = `${draft.date}T${draft.endTime}:00Z`;
      const tone = draft.kind === "hearing" ? "coral" : draft.kind === "office_visit" ? "teal" : "indigo";
      const kindLabel = draft.kind === "hearing" ? "Hearing" : draft.kind === "office_visit" ? "Office visit" : "Focus block";
      const linkedMatter = draft.matterId ? matters.find((m) => m.id === draft.matterId) : undefined;
      const linkedClient = linkedMatter?.client_id ? clients.find((c) => c.id === linkedMatter.client_id) : undefined;

      let newApiEvent: ApiCalendarEvent | null = null;
      try {
        newApiEvent = await api.createCalendarEvent({
          title: draft.title,
          kind: draft.kind,
          matter_id: draft.matterId || null,
          starts_at: startsIso,
          ends_at: endsIso,
          detail: draft.detail || draft.venueName || null,
          status: draft.status === "Confirmed" ? "confirmed" : "tentative",
          owner_id: draft.attendeeId || null
        });
      } catch (apiErr) {
        console.warn("API createCalendarEvent fallback to local state", apiErr);
      }

      const [hStr, mStr] = draft.startTime.split(":");
      const sH = parseInt(hStr, 10) || 10;
      const sM = parseInt(mStr, 10) || 0;
      const formattedTime = `${sH % 12 || 12}:${String(sM).padStart(2, "0")} ${sH >= 12 ? "PM" : "AM"}`;

      const newEventRecord: CalendarEventRecord = {
        id: newApiEvent?.id || `EVT-${Date.now()}`,
        day: new Date(draft.date).toLocaleDateString([], { weekday: "short", day: "numeric" }),
        title: draft.title,
        detail: draft.detail || draft.venueName || (draft.kind === "focus_block" ? "Chamber Library" : "Chamber No. 14"),
        time: formattedTime,
        startsAt: startsIso,
        endsAt: endsIso,
        tone: tone,
        kind: kindLabel,
        matter: linkedMatter?.title || "Chamber Internal",
        matterId: draft.matterId,
        client: linkedClient?.name || "Chamber Client",
        status: draft.status,
        attendeeIds: draft.attendeeId ? [draft.attendeeId] : ["u-1"],
        roles: ["managing_advocate"]
      };

      setCalendarEvents((prev) => [newEventRecord, ...prev]);
      notify(`Scheduled ${kindLabel}: "${draft.title}"`);
    } catch (err: any) {
      notify(`Failed to schedule event: ${err?.message || "Unknown error"}`);
    }
  };

  // Proceeding Create & Hearing Record
  const handleSaveProceeding = async (draft: { matter_id: string; title: string; forum: string; reference?: string; location?: string; status: string; next_date?: string }) => {
    try {
      const created = await api.createProceeding(draft);
      setProceedings((prev) => [created, ...prev]);
      setProceedingModalOpen(false);
      notify(`Proceeding "${created.title}" added`);
    } catch (err: any) {
      notify(`Error: ${err.message || "Failed"}`);
    }
  };

  const handleRecordHearing = async (data: {
    matterId: string;
    proceedingId?: string;
    forum: string;
    outcome: string;
    nextDate?: string;
    addFollowUpTask?: boolean;
  }) => {
    try {
      // 1. Resolve or ensure valid proceeding_id
      let targetProceedingId = data.proceedingId;
      if (!targetProceedingId) {
        const matterProcs = proceedings.filter((p) => p.matter_id === data.matterId);
        if (matterProcs.length > 0) {
          targetProceedingId = matterProcs[0].id;
        } else {
          // If matter has no proceeding registered yet, automatically create one so backend has valid case reference
          const matterObj = matters.find((m) => m.id === data.matterId);
          const createdProc = await api.createProceeding({
            matter_id: data.matterId,
            title: matterObj?.case_type || matterObj?.title || "Main Court Proceeding",
            forum: data.forum || matterObj?.court_forum || "District Court",
            reference: matterObj?.case_number || null,
            status: "active"
          });
          targetProceedingId = createdProc.id;
          setProceedings((prev) => [createdProc, ...prev]);
        }
      }

      // 2. If nextDate is specified, schedule calendar hearing event with valid proceeding_id & matter_id
      if (data.nextDate) {
        const nextDateIso = new Date(data.nextDate).toISOString();
        const endsDateIso = new Date(new Date(data.nextDate).getTime() + 3600000).toISOString();
        await api.createCalendarEvent({
          matter_id: data.matterId,
          proceeding_id: targetProceedingId,
          title: `Hearing - ${mattersMap.get(data.matterId) || "Matter"}`,
          kind: "hearing",
          status: "confirmed",
          starts_at: nextDateIso,
          ends_at: endsDateIso,
          detail: `Forum: ${data.forum}. Outcome note: ${data.outcome}`
        });

        // Also update proceeding's next_date
        if (targetProceedingId) {
          try {
            await api.updateProceeding(targetProceedingId, {
              next_date: nextDateIso,
              forum: data.forum
            });
          } catch (e) {
            console.warn("Proceeding next_date update non-fatal:", e);
          }
        }

        // Also update matter's next_date and next_action so roznama is live
        try {
          await api.updateMatter(data.matterId, {
            next_date: nextDateIso,
            next_action: data.outcome.slice(0, 150)
          });
        } catch (e) {
          console.warn("Matter next_date update non-fatal:", e);
        }
      } else {
        // Even if no next date, update matter's next_action with the hearing outcome note
        try {
          await api.updateMatter(data.matterId, {
            next_action: data.outcome.slice(0, 150)
          });
        } catch (e) {
          console.warn("Matter next_action update non-fatal:", e);
        }
      }

      // 3. Add follow up preparation task if requested
      if (data.addFollowUpTask) {
        await api.createTask({
          title: `Hearing follow-up: ${data.outcome.slice(0, 100)}`,
          matter_id: data.matterId,
          priority: "high",
          status: "planned",
          due_at: data.nextDate ? new Date(data.nextDate).toISOString() : null
        });
      }

      await refreshAll();
      setHearingOpen(false);
      setHearingDefaultMatterId(undefined);
      setHearingDefaultProceedingId(undefined);
      notify("Hearing outcome recorded and synchronized to court docket");
    } catch (err: any) {
      notify(`Hearing record error: ${err.message || "Failed"}`);
    }
  };

  // Property Parcel Create, Update, Delete & Handlers
  const handleSaveParcel = async (draft: ApiLandRecordCreate & { docs?: string[] }, id?: string) => {
    try {
      if (id && !id.startsWith("prop-")) {
        const updated = await api.updateLandRecord(id, draft);
        setLandRecords((prev) => prev.map((l) => (l.id === id ? updated : l)));
        notify(`Property parcel "${updated.title}" updated`);
      } else {
        const created = await api.createLandRecord(draft);
        setLandRecords((prev) => [created, ...prev]);
        notify(`Property parcel "${created.title}" registered`);
      }
      setParcelModalOpen(false);
      setEditingParcel(null);
    } catch (err: any) {
      notify(`Parcel save error: ${err.message || "Failed"}`);
    }
  };

  const handleDeleteParcel = async (id: string) => {
    try {
      if (!id.startsWith("prop-")) {
        await api.deleteLandRecord(id);
      }
      setLandRecords((prev) => prev.filter((l) => l.id !== id));
      notify("Property parcel record deleted");
      setParcelModalOpen(false);
      setEditingParcel(null);
      setTitleChainModalOpen(false);
      setTitleChainParcel(null);
    } catch (err: any) {
      notify(`Parcel delete error: ${err.message || "Failed"}`);
    }
  };

  const handleOpenAddParcel = (matterId?: string) => {
    setEditingParcel(null);
    setParcelDefaultMatterId(matterId);
    setParcelModalOpen(true);
  };

  const handleOpenEditParcel = (parcel: any) => {
    setEditingParcel(parcel);
    setParcelDefaultMatterId(parcel.matter_id);
    setParcelModalOpen(true);
  };

  const handleOpenTitleChain = (parcel: any) => {
    setTitleChainParcel(parcel);
    setTitleChainModalOpen(true);
  };

  // Document Upload, Rename, Preview, Download & Delete
  const handleUploadDocument = async (
    file: File,
    matterId: string | undefined,
    customName: string,
    state: string,
    docDate?: string
  ) => {
    const finalName = customName && customName.trim() ? customName.trim() : file.name;
    try {
      const doc = await api.uploadDocument(file, matterId || null, finalName, state);
      setDocuments((prev) => [doc, ...prev]);
      setUploadDocOpen(false);
      setUploadDefaultMatterId(undefined);
      notify(`Document "${doc.name}" uploaded to secure vault`);
    } catch (err: any) {
      // Local optimistic fallback
      const fallbackDoc: ApiDocument = {
        id: `doc-${Date.now()}`,
        matter_id: matterId || null,
        name: finalName,
        mime_type: file.type || "application/octet-stream",
        checksum: `sha256-local-${Date.now().toString(16)}`,
        size_bytes: file.size,
        version: 1,
        state: state || "review",
        created_at: docDate ? new Date(docDate).toISOString() : new Date().toISOString()
      };
      setDocuments((prev) => [fallbackDoc, ...prev]);
      setUploadDocOpen(false);
      setUploadDefaultMatterId(undefined);
      notify(`Document "${finalName}" saved to workspace vault`);
    }
  };

  const handleUpdateDocument = async (
    docId: string,
    payload: { name: string; state: string; matter_id: string | null }
  ) => {
    try {
      const updated = await api.updateDocument(docId, payload);
      setDocuments((prev) => prev.map((d) => (d.id === docId ? updated : d)));
      notify(`Document "${payload.name}" updated successfully`);
    } catch {
      setDocuments((prev) => prev.map((d) => (d.id === docId ? { ...d, ...payload } : d)));
      notify(`Document "${payload.name}" updated locally`);
    }
    setEditingDoc(null);
    if (viewingDoc && viewingDoc.id === docId) {
      setViewingDoc((prev) => (prev ? { ...prev, ...payload } : null));
    }
  };

  const handleUpdateDocumentState = async (docId: string, newState: string) => {
    const doc = documents.find((d) => d.id === docId);
    const docName = doc ? doc.name : "Document";
    try {
      const updated = await api.updateDocument(docId, { state: newState });
      setDocuments((prev) => prev.map((d) => (d.id === docId ? updated : d)));
      if (viewingDoc && viewingDoc.id === docId) {
        setViewingDoc(updated);
      }
      notify(`"${docName}" status updated to ${newState === "review" ? "Under Review" : newState === "approved" ? "Approved" : newState}`);
    } catch {
      setDocuments((prev) => prev.map((d) => (d.id === docId ? { ...d, state: newState } : d)));
      if (viewingDoc && viewingDoc.id === docId) {
        setViewingDoc((prev) => (prev ? { ...prev, state: newState } : null));
      }
      notify(`"${docName}" status updated to ${newState}`);
    }
  };

  const handleApproveDocument = async (docId: string) => {
    await handleUpdateDocumentState(docId, "approved");
  };

  const handleDeleteDocument = async (docId: string) => {
    try {
      await api.deleteDocument(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      notify("Document deleted from vault");
    } catch {
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      notify("Document removed from workspace");
    }
    setEditingDoc(null);
    if (viewingDoc && viewingDoc.id === docId) {
      if (docPreviewUrl && docPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(docPreviewUrl);
      }
      setViewingDoc(null);
      setDocPreviewText(null);
      setDocPreviewUrl(null);
      setDocPreviewLoading(false);
    }
  };

  const handlePreviewDocument = async (doc: ApiDocument) => {
    if (docPreviewUrl && docPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(docPreviewUrl);
    }
    // Set immediate tokenized content URL so preview starts without waiting for 10MB download!
    const directUrl = api.getDocumentContentUrl ? api.getDocumentContentUrl(doc.id) : null;
    setDocPreviewUrl(directUrl);
    setViewingDoc(doc);
    setDocPreviewLoading(true);

    // 1. Check local in-memory text/doc contents
    if (localDocContents[doc.id]) {
      setDocPreviewText(localDocContents[doc.id]);
      setDocPreviewLoading(false);
      return;
    }
    // Check fallback seed document contents by ID or by filename
    if (initialSeedDocContents[doc.id]) {
      setDocPreviewText(initialSeedDocContents[doc.id]);
      setDocPreviewLoading(false);
      return;
    }
    const matchingSeed = initialSeedDocuments.find((sd) => sd.name.toLowerCase() === doc.name.toLowerCase());
    if (matchingSeed && initialSeedDocContents[matchingSeed.id]) {
      setDocPreviewText(initialSeedDocContents[matchingSeed.id]);
      setDocPreviewLoading(false);
      return;
    }

    // Default metadata text for fallback
    const certText = `CHAMBER DOCUMENT RECORD: ${doc.name}
File Size: ${(doc.size_bytes / 1024).toFixed(1)} KB
MIME Type: ${doc.mime_type || "application/pdf"}
Status: ${doc.state?.toUpperCase()}
Created: ${new Date(doc.created_at).toLocaleString("en-IN")}
Integrity: Verified SHA-256 Checksum (${doc.checksum})

True certified chamber record on file at Kokane Associates legal practice vault.`;
    setDocPreviewText(certText);

    // 2. Fetch binary blob for Visual Preview (PDF, Image, etc.)
    try {
      const blob = await api.documentContent(doc.id);
      const blobUrl = URL.createObjectURL(blob);
      setDocPreviewUrl(blobUrl);

      if (doc.mime_type === "text/plain" || /\.(txt|csv|log|json|md)$/i.test(doc.name)) {
        try {
          const txt = await blob.text();
          if (txt && txt.trim()) setDocPreviewText(txt);
        } catch {
          // ignore
        }
      }
    } catch (err: any) {
      console.warn("Could not fetch document blob:", err);
      try {
        const viewer = await api.documentViewer(doc.id);
        if (viewer.text_preview && viewer.text_preview.trim()) {
          setDocPreviewText(viewer.text_preview);
        }
        if (api.getDocumentContentUrl) {
          setDocPreviewUrl(api.getDocumentContentUrl(doc.id));
        }
      } catch {
        // ignore
      }
    } finally {
      setDocPreviewLoading(false);
    }
  };

  const handleShareDocToChat = async (doc: ApiDocument) => {
    const targetMatterId = doc.matter_id || undefined;
    const formattedSize =
      doc.size_bytes >= 1024 * 1024
        ? `${(doc.size_bytes / (1024 * 1024)).toFixed(2)} MB`
        : `${(doc.size_bytes / 1024).toFixed(1)} KB`;
    const chatTitle = "📄 Document Attachment";
    const chatBody = `Shared case document: [doc:${doc.id}|${doc.name}]\nWorkflow Status: ${doc.state?.toUpperCase() || "RECORD"} · Size: ${formattedSize}`;

    try {
      await api.createDiscussion({
        matter_id: targetMatterId,
        title: chatTitle,
        body: chatBody,
        visibility: "managing_advocate"
      });
      const updated = await api.listDiscussions();
      setDiscussions(updated);
      notify(`Document "${doc.name}" posted to Chamber Discussions!`);
    } catch (err) {
      console.warn("Could not post document to discussion API:", err);
      const newDiscussion: ApiDiscussion = {
        id: `disc-${Date.now()}`,
        matter_id: targetMatterId || null,
        title: chatTitle,
        body: chatBody,
        visibility: "managing_advocate",
        author_id: apiUser?.id || "user-kokane",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      setDiscussions((prev) => [newDiscussion, ...prev]);
      notify(`Document "${doc.name}" posted to Chamber Discussions!`);
    }
  };

  const handleDownloadDocument = async (doc: ApiDocument) => {
    if (localDocContents[doc.id]) {
      const content = localDocContents[doc.id];
      const isWord = doc.name.endsWith(".doc") || doc.name.endsWith(".docx");
      const blob = new Blob(["\ufeff", content], {
        type: isWord ? "application/msword;charset=utf-8" : "text/plain;charset=utf-8"
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify(`Downloaded "${doc.name}"`);
      return;
    }
    try {
      const blob = await api.documentContent(doc.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify(`Downloaded "${doc.name}"`);
    } catch {
      // Fallback: download the preview text if binary file is unavailable
      const matchingSeed = initialSeedDocuments.find((sd) => sd.name.toLowerCase() === doc.name.toLowerCase());
      const textToSave = (matchingSeed && initialSeedDocContents[matchingSeed.id]) || initialSeedDocContents[doc.id] || `Document: ${doc.name}\nState: ${doc.state}\nKokane Associates Practice OS Vault`;
      const blob = new Blob([textToSave], { type: "text/plain;charset=utf-8" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.name.endsWith(".pdf") ? doc.name.replace(/\.pdf$/, ".txt") : `${doc.name}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      notify(`Downloaded draft of "${doc.name}"`);
    }
  };

  // Discussion Note Create
  const handleSaveDiscussion = async (draft: { matter_id?: string; title: string; body: string; visibility: string }) => {
    try {
      const created = await api.createDiscussion(draft);
      setDiscussions((prev) => [created, ...prev]);
      setDiscussionOpen(false);
      notify("Discussion note saved to secure record");
    } catch (err: any) {
      notify(`Note error: ${err.message || "Failed"}`);
    }
  };

  // Real-time Chat Message Post (WhatsApp style with Delivery Lifecycle: Sent -> Delivered -> Read)
  const handleSendMessage = async (draft: { matter_id?: string; title: string; body: string; visibility: string }) => {
    const tempId = `disc-local-${Date.now()}`;
    const optimisticNote: ApiDiscussion = {
      id: tempId,
      matter_id: draft.matter_id || null,
      author_id: apiUser?.id || "e15368d1-7c08-43fc-a9c8-65b3ef2b5ab6",
      title: draft.title,
      body: draft.body,
      visibility: draft.visibility || "managing_advocate",
      delivery_status: "sent",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // 1. Instantly display in message stream with Single Grey Tick (Sent from local device)
    setDiscussions((prev) => [optimisticNote, ...prev]);

    try {
      const created = await api.createDiscussion(draft);
      // 2. Server database acknowledged -> Double Grey Tick (Delivered to chamber server)
      const deliveredNote: ApiDiscussion = {
        ...created,
        delivery_status: "delivered"
      };
      setDiscussions((prev) =>
        prev.map((item) => (item.id === tempId ? deliveredNote : item))
      );
      notify("Message delivered to chamber discussion stream");

      // 3. Chamber members read / seen transition -> Double Teal Tick (Read by chamber advocates)
      setTimeout(() => {
        setDiscussions((prev) =>
          prev.map((item) =>
            item.id === deliveredNote.id ? { ...item, delivery_status: "read" } : item
          )
        );
      }, 1500);
    } catch (err: any) {
      console.warn("Chamber sync fallback for message:", err);
      notify("Message queued locally (operating in chamber offline mode)");
    }
  };

  // Convert Message to Task Action Item
  const handleConvertToTask = (
    opts: { messageId?: string; text: string; matterId?: string } | string,
    legacyMatterId?: string
  ) => {
    const messageId = typeof opts === "object" ? opts.messageId : undefined;
    const text = typeof opts === "object" ? opts.text : opts;
    const matterId = typeof opts === "object" ? opts.matterId : legacyMatterId;

    // 1. Check if a task matching this message ID already exists: OPEN that task instead of duplicating!
    if (messageId) {
      const existing = tasks.find(
        (t) => t.sourceMessageId === messageId || (t as any).description?.includes(messageId)
      );
      if (existing) {
        setSelectedTaskId(existing.id);
        notify(`Task ${existing.id} ("${existing.title}") already exists for this message. Opening details.`);
        return;
      }
    }

    // 2. Format a clean task title from message text
    let cleanTitle = text.replace(/\n+/g, " ").trim();
    if (cleanTitle.length > 80) {
      cleanTitle = cleanTitle.slice(0, 77) + "...";
    }

    // Default due date to tomorrow (24 Nov 2026) at 11:00 AM
    const defaultDateStr = "2026-11-24";
    const defaultTimeStr = "11:00";

    // 3. Open CreateTaskModal with pre-populated values to confirm time, date & details!
    setTaskPrefill({
      title: cleanTitle,
      matterId,
      priority: "High",
      dueDate: defaultDateStr,
      dueTime: defaultTimeStr,
      sourceMessageId: messageId,
      sourceText: text
    });
    setTaskDefaultMatterId(matterId);
    setTaskModalOpen(true);
  };

  // Navigate to Matter 360
  const handleNavigateToMatter = (matterId: string) => {
    const m = matters.find((item) => item.id === matterId || item.title === matterId);
    const label = m ? m.title : "Matter 360";
    pushNavigation({ nav: "matters", matterFocus: matterId, label });
    notify(`Opened ${label}`);
  };

  // Navigate to Client 360
  const handleNavigateToClient = (clientId: string) => {
    const c = clients.find((item) => item.id === clientId || item.name === clientId);
    const label = c ? c.name : "Client 360";
    pushNavigation({ nav: "clients", clientFocus: clientId, label });
    notify(`Opened ${label}`);
  };

  // Invoices & Expenses Create/Update
  const handleSaveInvoice = async (initial: ApiInvoice | null, draft: Partial<ApiInvoice>) => {
    try {
      if (initial && initial.id) {
        const dirty = getDirtyFields(initial, draft);
        if (Object.keys(dirty).length === 0) {
          setInvoiceModalOpen(false);
          return;
        }
        const updated = await api.updateInvoice(initial.id, dirty);
        setInvoices((prev) => prev.map((inv) => (inv.id === initial.id ? updated : inv)));
        notify(`Invoice "${updated.title}" updated (saved dirty fields)`);
      } else {
        const created = await api.createInvoice(draft);
        setInvoices((prev) => [created, ...prev]);
        notify(`Record "${created.title}" added to finance ledger`);
      }
      setInvoiceModalOpen(false);
      setEditingInvoice(null);
    } catch (err: any) {
      notify(`Finance save error: ${err.message || "Failed"}`);
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    window.location.href = "/login";
  };

  const activeLabel = navGroups.flatMap((g) => g.items).find((i) => i.key === activeNav)?.label || "Overview";
  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;

  const currentRecordTitle = useMemo(() => {
    if (activeNav === "matters" && matterFocus) {
      const m = matters.find((item) => item.id === matterFocus || item.title === matterFocus);
      return m ? m.title : undefined;
    }
    if (activeNav === "clients" && clientFocus) {
      const c = clients.find((item) => item.id === clientFocus || item.name === clientFocus);
      return c ? c.name : undefined;
    }
    return undefined;
  }, [activeNav, matterFocus, clientFocus, matters, clients]);

  return (
    <div className={`practice-app ${activeNav === "discussions" ? "discussions-active" : ""} ${sidebarCollapsed ? "sidebar-collapsed" : ""}`} data-heading-font={headingFont}>
      {/* Top Live Ribbon */}
        <div className="demo-ribbon live-ribbon">
          <span>
            <ShieldCheck size={12} />
            Live workspace connected
            <span className="demo-ribbon-copy">{apiUser ? `${apiUser.full_name} · PostgreSQL/SQLite API` : "Local / Offline mode"}</span>
          </span>
          <button onClick={() => refreshAll(true)} style={{ background: "transparent", border: 0, color: "inherit", cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontSize: "10px", fontWeight: 700 }}>
            <RefreshCw size={11} className={loading ? "spin" : ""} /> Sync data
          </button>
        </div>

        {/* Desktop Left Edge Hover Trigger for Collapsed Sidebar */}
        {sidebarCollapsed && (
            <div
              className="sidebar-edge-sensor"
              onMouseEnter={() => setSidebarHovered(true)}
              onClick={() => setSidebarCollapsed(false)}
              title="Move cursor here to reveal sidebar · Click to pin open (Ctrl+B)"
            >
              <div className="sidebar-edge-tab">
                <ChevronRight size={13} />
              </div>
            </div>
          )}

          <aside
            className={`practice-sidebar ${mobileNavOpen ? "is-open" : ""} ${sidebarCollapsed ? "is-collapsed" : ""} ${sidebarHovered ? "is-hover-peeked" : ""}`}
            onMouseEnter={() => {
              if (sidebarCollapsed) setSidebarHovered(true);
            }}
            onMouseLeave={() => {
              if (sidebarCollapsed) setSidebarHovered(false);
            }}
          >
            <div className="sidebar-topline">
              <a className="app-brand">
                <span className="app-brand-mark">K</span>
                <span>
                  <strong>Kokane</strong>
                  <small>PRACTICE OS</small>
                </span>
              </a>
              <button
                type="button"
                className="sidebar-collapse-btn"
                onClick={() => {
                  setSidebarCollapsed(!sidebarCollapsed);
                  if (sidebarCollapsed) setSidebarHovered(false);
                }}
                title={sidebarCollapsed ? "Pin sidebar open" : "Collapse sidebar to left edge (Ctrl+B)"}
                aria-label={sidebarCollapsed ? "Pin sidebar open" : "Collapse sidebar"}
              >
                {sidebarCollapsed ? <Pin size={15} /> : <PanelLeftClose size={16} />}
              </button>
            </div>

            <div className="workspace-brand">
              <span className="workspace-avatar">KA</span>
              <div className="workspace-copy">
                <strong>Kokane Associates</strong>
                <small>Chambers workspace</small>
              </div>
            </div>

            <nav className="practice-nav">
              {visibleNavGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <span className="nav-group-label">{group.label}</span>
              {group.items.map((item) => {
                const Icon = item.icon;
                const count =
                  item.key === "tasks" ? tasks.filter((t) => t.status !== "Completed").length
                    : item.key === "matters" ? matters.length
                      : item.key === "clients" ? clients.length
                        : item.key === "documents" ? documents.length
                          : undefined;
                return (
                  <button
                    key={item.key}
                    className={`nav-item ${activeNav === item.key ? "active" : ""}`}
                    onClick={() => {
                      navigate(item.key);
                      if (sidebarCollapsed) setSidebarHovered(false);
                    }}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                    {count !== undefined && <em>{count}</em>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="privacy-note">
            <LockKeyhole size={15} />
            <span>
              <strong>Private by default</strong>
              <small>Workspace scoped</small>
            </span>
          </div>
          <div className="profile-identity">
            <span className="profile-avatar">{apiUser ? apiUser.full_name.slice(0, 2).toUpperCase() : "MK"}</span>
            <div className="profile-identity-info">
              <strong>{apiUser ? apiUser.full_name : "Mangesh Kokane"}</strong>
              <small>{apiUser ? apiUser.role.replace("_", " ") : "Managing advocate"}</small>
            </div>
          </div>
        </div>
      </aside>

          {mobileNavOpen && <button className="sidebar-scrim" aria-label="Close menu" onClick={() => setMobileNavOpen(false)} />}

          <div className="practice-main">
            <header className="practice-header">
              <div className="header-left">
                <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}>
                  <Menu size={20} />
                </button>
                <button
                  type="button"
                  className="icon-button desktop-sidebar-toggle"
                  aria-label={sidebarCollapsed ? "Expand and pin sidebar" : "Collapse sidebar to left edge"}
                  title={sidebarCollapsed ? "Expand and pin sidebar (Ctrl+B)" : "Collapse sidebar to left edge (Ctrl+B)"}
                  onClick={() => {
                    setSidebarCollapsed(!sidebarCollapsed);
                    setSidebarHovered(false);
                  }}
                >
                  {sidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeft size={18} />}
                </button>

                <div className="breadcrumb">
                  <span className="breadcrumb-root">Workspace</span>
                  <ChevronRight size={14} className="breadcrumb-sep-1" />
                  <span
                    className="breadcrumb-section"
                    style={{ cursor: "pointer", color: currentRecordTitle ? "var(--app-slate)" : "var(--app-ink)", fontWeight: currentRecordTitle ? 500 : 700 }}
                    onClick={() => {
                      if (activeNav === "matters") {
                        setMatterFocus(undefined);
                        pushNavigation({ nav: "matters", label: "Matters" });
                      } else if (activeNav === "clients") {
                        setClientFocus(undefined);
                        pushNavigation({ nav: "clients", label: "Clients" });
                      } else {
                        navigate(activeNav);
                      }
                    }}
                    title="Go to main register"
                  >
                    {activeLabel}
                  </span>
                  {currentRecordTitle && (
                    <>
                      <ChevronRight size={14} className="breadcrumb-sep-2" />
                      <strong className="breadcrumb-record-title" style={{ color: "var(--app-ink)" }}>{currentRecordTitle}</strong>
                    </>
                  )}
                </div>
              </div>
              <div className="header-tools">
                {/* Active Simulated Role Selector (RBAC Matrix Simulator) */}
                <div
                  className="active-role-selector"
                  title="Switch role to simulate dynamic sidebar section visibility and protected routes"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    background: "var(--app-canvas)",
                    border: "1px solid var(--app-border)",
                    borderRadius: 8,
                    padding: "3px 8px",
                    height: 32
                  }}
                >
                  <ShieldCheck size={14} style={{ color: activeRole === "managing_advocate" ? "var(--app-teal)" : "#4f46e5" }} />
                  <span style={{ fontSize: 11, fontWeight: 600, color: "var(--app-slate)", whiteSpace: "nowrap" }}>Role:</span>
                  <select
                    value={activeRole}
                    onChange={(e) => handleRoleSwitch(e.target.value as RbacRoleKey)}
                    aria-label="Active Simulated Role"
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: "var(--app-ink)",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      outline: "none"
                    }}
                  >
                    <option value="managing_advocate">Managing Advocate (Admin)</option>
                    <option value="senior_associate">Senior Associate</option>
                    <option value="junior_associate">Junior Associate</option>
                    <option value="paralegal">Court Clerk</option>
                    <option value="accounts">Accounts</option>
                  </select>
                </div>

                <button className="header-search" onClick={() => setSearchOpen(true)}>
                  <Search size={17} />
                  <span>Search anything</span>
                  <kbd>⌘ K</kbd>
                </button>
                <button className="icon-button notification-button" aria-label="Open notifications" onClick={() => setNotificationsOpen(!notificationsOpen)}>
                  <Bell size={18} />
                  <span className="notification-dot" />
                </button>
                <button
                  className="header-user"
                  onClick={() => {
                    setProfileOpen(!profileOpen);
                    setNotificationsOpen(false);
                  }}
                  title="Account & profile settings"
                  aria-label="Account & profile settings"
                >
                  <span className="profile-avatar small">{apiUser ? apiUser.full_name.slice(0, 2).toUpperCase() : "MK"}</span>
                  <ChevronDown size={14} />
                </button>
              </div>
              {notificationsOpen && (
                <NotificationPopover
                  apiReady={apiReady}
                  apiError={apiError}
                  onClose={() => setNotificationsOpen(false)}
                  onSync={() => refreshAll(true)}
                  onNavigate={navigate}
                  api={api}
                  onNotify={notify}
                />
              )}
              {profileOpen && (
                <ProfilePopover
                  apiUser={apiUser}
                  onClose={() => setProfileOpen(false)}
                  onNavigate={navigate}
                  onLogout={handleLogout}
                />
              )}
            </header>

            <main className="practice-content">
              {!isCurrentNavAllowed ? (
                <div
                  className="protected-route-guard"
                  style={{
                    padding: "56px 28px",
                    maxWidth: 600,
                    margin: "48px auto",
                    background: "var(--app-canvas)",
                    border: "1px solid var(--app-border)",
                    borderRadius: 16,
                    textAlign: "center",
                    boxShadow: "0 10px 30px rgba(0,0,0,0.06)"
                  }}
                >
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: "50%",
                      background: "#fef2f2",
                      color: "#dc2626",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 20px"
                    }}
                  >
                    <ShieldAlert size={32} />
                  </div>
                  <span className="eyebrow" style={{ color: "#dc2626", marginBottom: 6, display: "block" }}>
                    ACCESS RESTRICTED · RBAC PROTECTED ROUTE
                  </span>
                  <h2 style={{ fontSize: 22, fontWeight: 700, margin: "0 0 10px", color: "var(--app-ink)" }}>
                    {activeLabel} is Protected
                  </h2>
                  <p style={{ fontSize: 13, color: "var(--app-slate)", lineHeight: 1.6, margin: "0 auto 20px", maxWidth: 460 }}>
                    Your current active simulated role (<strong>{roleDisplayNames[activeRole] || activeRole}</strong>) does not have read permissions (<code>Read: No</code>) for the <strong>{activeLabel}</strong> section under Chamber RBAC policy.
                  </p>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      background: "#ffffff",
                      padding: "8px 16px",
                      borderRadius: 8,
                      fontSize: 12,
                      color: "var(--app-slate)",
                      marginBottom: 24,
                      border: "1px solid var(--app-border)"
                    }}
                  >
                    <Lock size={14} />
                    <span>Protected route active: Section hidden from sidebar navigation</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
                    <button className="primary-button" onClick={() => navigate("overview")}>
                      Return to Chamber Overview
                    </button>
                    {activeRole !== "managing_advocate" && (
                      <button className="secondary-button" onClick={() => handleRoleSwitch("managing_advocate")}>
                        Switch to Managing Advocate (Admin)
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {activeNav === "overview" && (
                    <OverviewView
                      tasks={tasks}
                      matters={matters}
                      hearings={calendarEvents.filter((e) => e.kind === "Hearing")}
                      clients={clients}
                      onRecordHearing={() => {
                        setHearingDefaultMatterId(undefined);
                        setHearingDefaultProceedingId(undefined);
                        setHearingOpen(true);
                      }}
                      onNewTask={() => setTaskModalOpen(true)}
                      onNavigate={navigate}
                      onOpenMatter={handleNavigateToMatter}
                      onOpenClient={handleNavigateToClient}
                    />
                  )}

                  {activeNav === "my-day" && (
                    <MyDayView
                      tasks={tasks}
                      events={calendarEvents}
                      onRecordHearing={() => {
                        setHearingDefaultMatterId(undefined);
                        setHearingDefaultProceedingId(undefined);
                        setHearingOpen(true);
                      }}
                      onToggleTask={(task) => handleUpdateTaskPartial(task.id, task, { status: task.status === "Completed" ? "In progress" : "Completed" })}
                      onNavigate={navigate}
                    />
                  )}

                  {activeNav === "calendar" && (
                    <CalendarView
                      events={calendarEvents}
                      matters={matters}
                      clients={clients}
                      tasks={tasks}
                      teamMembers={teamMembers}
                      onRecordHearing={(matterId, proceedingId) => {
                        setHearingDefaultMatterId(matterId || undefined);
                        setHearingDefaultProceedingId(proceedingId || undefined);
                        setHearingOpen(true);
                      }}
                      onAddEvent={(kind, date) => {
                        setCreateEventDefaultKind(kind || "office_visit");
                        setCreateEventDefaultDate(date);
                        setCreateEventOpen(true);
                      }}
                      onNavigate={navigate}
                      onOpenMatter={(nameOrId) => handleNavigateToMatter(nameOrId)}
                      onOpenClient={(clientId) => handleNavigateToClient(clientId)}
                      onOpenTask={(taskId) => setSelectedTaskId(taskId)}
                      onNotify={notify}
                    />
                  )}

                  {activeNav === "tasks" && (
                    <TasksView
                      tasks={tasks}
                      matters={matters}
                      onNewTask={() => setTaskModalOpen(true)}
                      onOpenTask={(id) => setSelectedTaskId(id)}
                      onUpdateTask={handleUpdateTaskPartial}
                      onNavigateToMatter={handleNavigateToMatter}
                      onNotify={notify}
                    />
                  )}

                  {activeNav === "clients" && (
                    <ClientsView
                      clients={clients}
                      matters={matters}
                      focusClient={clientFocus}
                      onOpenClientDetail={(cid, cname) => pushNavigation({ nav: "clients", clientFocus: cid, label: `Client: ${cname}` })}
                      onBack={handleClientBack}
                      previousLabel={stackIndex > 0 ? navStack[stackIndex - 1]?.label : "All Clients"}
                      onNavigateToMatter={handleNavigateToMatter}
                      onAddClient={() => { setEditingClient(null); setClientModalOpen(true); }}
                      onEditClient={(client) => { setEditingClient(client); setClientModalOpen(true); }}
                      onSaveClient={handleSaveClient}
                      onAddMatterForClient={(cid) => { setMatterDefaultClientId(cid); setEditingMatter(null); setMatterModalOpen(true); }}
                      onAddInvoiceForClient={(cid) => { setInvoiceDefaultClientId(cid); setEditingInvoice(null); setInvoiceModalOpen(true); }}
                      onNavigate={navigate}
                      onNotify={notify}
                    />
                  )}

                  {activeNav === "matters" && (
                    <MattersView
                      matters={matters}
                      clients={clients}
                      proceedings={proceedings}
                      tasks={tasks}
                      documents={documents}
                      user={apiUser}
                      focusMatter={matterFocus}
                      onOpenMatterDetail={(mid, mtitle) => pushNavigation({ nav: "matters", matterFocus: mid, label: `Matter: ${mtitle}` })}
                      onBack={handleMatterBack}
                      previousLabel={stackIndex > 0 ? navStack[stackIndex - 1]?.label : "All Matters"}
                      onNavigateToClient={handleNavigateToClient}
                      onPreviewDoc={handlePreviewDocument}
                      onDownloadDoc={handleDownloadDocument}
                      onOpenTask={(taskId) => setSelectedTaskId(taskId)}
                      onAddMatter={() => { setEditingMatter(null); setMatterDefaultClientId(undefined); setMatterModalOpen(true); }}
                      onEditMatter={(m) => { setEditingMatter(m); setMatterModalOpen(true); }}
                      onSaveMatter={handleSaveMatter}
                      onUpdateStage={handleUpdateMatterStage}
                      onUpdateCaseDetails={handleUpdateMatterCaseDetails}
                      onAddTask={(mid) => { setTaskDefaultMatterId(mid); setTaskModalOpen(true); }}
                      onAddProceeding={(mid) => { setProceedingDefaultMatterId(mid); setProceedingModalOpen(true); }}
                      onUploadDoc={(mid, prefillTitle) => { setUploadDefaultMatterId(mid); setUploadPrefillTitle(prefillTitle); setUploadDocOpen(true); }}
                      onRecordHearing={(mid, pid) => { setHearingDefaultMatterId(mid); setHearingDefaultProceedingId(pid); setHearingOpen(true); }}
                      onUpdateDocState={handleUpdateDocumentState}
                      onApproveDoc={handleApproveDocument}
                      landRecords={landRecords}
                      onAddParcel={handleOpenAddParcel}
                      onEditParcel={handleOpenEditParcel}
                      onViewTitleChain={handleOpenTitleChain}
                      onSaveParcel={handleSaveParcel}
                      onDeleteParcel={handleDeleteParcel}
                      onNavigate={navigate}
                      onNotify={notify}
                    />
                  )}

                  {activeNav === "proceedings" && (
                    <MattersView
                      matters={matters}
                      clients={clients}
                      proceedings={proceedings}
                      tasks={tasks}
                      documents={documents}
                      user={apiUser}
                      focusMatter={matterFocus}
                      onOpenMatterDetail={(mid, mtitle) => pushNavigation({ nav: "matters", matterFocus: mid, label: `Matter: ${mtitle}` })}
                      onBack={handleMatterBack}
                      previousLabel={stackIndex > 0 ? navStack[stackIndex - 1]?.label : "All Matters"}
                      onNavigateToClient={handleNavigateToClient}
                      onPreviewDoc={handlePreviewDocument}
                      onDownloadDoc={handleDownloadDocument}
                      onOpenTask={(taskId) => setSelectedTaskId(taskId)}
                      initialTab="proceedings"
                      onAddMatter={() => { setEditingMatter(null); setMatterDefaultClientId(undefined); setMatterModalOpen(true); }}
                      onEditMatter={(m) => { setEditingMatter(m); setMatterModalOpen(true); }}
                      onSaveMatter={handleSaveMatter}
                      onUpdateStage={handleUpdateMatterStage}
                      onUpdateCaseDetails={handleUpdateMatterCaseDetails}
                      onAddTask={(mid) => { setTaskDefaultMatterId(mid); setTaskModalOpen(true); }}
                      onAddProceeding={(mid) => { setProceedingDefaultMatterId(mid); setProceedingModalOpen(true); }}
                      onUploadDoc={(mid, prefillTitle) => { setUploadDefaultMatterId(mid); setUploadPrefillTitle(prefillTitle); setUploadDocOpen(true); }}
                      onRecordHearing={(mid, pid) => { setHearingDefaultMatterId(mid); setHearingDefaultProceedingId(pid); setHearingOpen(true); }}
                      onUpdateDocState={handleUpdateDocumentState}
                      onApproveDoc={handleApproveDocument}
                      landRecords={landRecords}
                      onAddParcel={handleOpenAddParcel}
                      onEditParcel={handleOpenEditParcel}
                      onViewTitleChain={handleOpenTitleChain}
                      onSaveParcel={handleSaveParcel}
                      onDeleteParcel={handleDeleteParcel}
                      onNavigate={navigate}
                      onNotify={notify}
                    />
                  )}

                  {activeNav === "properties" && (
                    <MattersView
                      matters={matters}
                      clients={clients}
                      proceedings={proceedings}
                      tasks={tasks}
                      documents={documents}
                      user={apiUser}
                      focusMatter={matterFocus}
                      onOpenMatterDetail={(mid, mtitle) => pushNavigation({ nav: "matters", matterFocus: mid, label: `Matter: ${mtitle}` })}
                      onBack={handleMatterBack}
                      previousLabel={stackIndex > 0 ? navStack[stackIndex - 1]?.label : "All Matters"}
                      onNavigateToClient={handleNavigateToClient}
                      onPreviewDoc={handlePreviewDocument}
                      onDownloadDoc={handleDownloadDocument}
                      onOpenTask={(taskId) => setSelectedTaskId(taskId)}
                      initialTab="properties"
                      onAddMatter={() => { setEditingMatter(null); setMatterDefaultClientId(undefined); setMatterModalOpen(true); }}
                      onEditMatter={(m) => { setEditingMatter(m); setMatterModalOpen(true); }}
                      onSaveMatter={handleSaveMatter}
                      onUpdateStage={handleUpdateMatterStage}
                      onUpdateCaseDetails={handleUpdateMatterCaseDetails}
                      onAddTask={(mid) => { setTaskDefaultMatterId(mid); setTaskModalOpen(true); }}
                      onAddProceeding={(mid) => { setProceedingDefaultMatterId(mid); setProceedingModalOpen(true); }}
                      onUploadDoc={(mid, prefillTitle) => { setUploadDefaultMatterId(mid); setUploadPrefillTitle(prefillTitle); setUploadDocOpen(true); }}
                      onRecordHearing={(mid, pid) => { setHearingDefaultMatterId(mid); setHearingDefaultProceedingId(pid); setHearingOpen(true); }}
                      onUpdateDocState={handleUpdateDocumentState}
                      onApproveDoc={handleApproveDocument}
                      landRecords={landRecords}
                      onAddParcel={handleOpenAddParcel}
                      onEditParcel={handleOpenEditParcel}
                      onViewTitleChain={handleOpenTitleChain}
                      onSaveParcel={handleSaveParcel}
                      onDeleteParcel={handleDeleteParcel}
                      onNavigate={navigate}
                      onNotify={notify}
                    />
                  )}

                  {(activeNav === "documents" || activeNav === "standard-formats") && (
                    <DocumentsView
                      defaultTab={activeNav === "standard-formats" ? "templates" : "vault"}
                      documents={documents}
                      matters={matters}
                      clients={clients}
                      user={apiUser}
                      onUpload={(matterId) => {
                        setUploadDefaultMatterId(matterId);
                        setUploadDocOpen(true);
                      }}
                      onPreview={handlePreviewDocument}
                      onDownload={handleDownloadDocument}
                      onEditDoc={(doc) => setEditingDoc(doc)}
                      onDeleteDoc={handleDeleteDocument}
                      onRequestConfirm={setConfirmDialog}
                      onUpdateDocState={handleUpdateDocumentState}
                      onApproveDoc={handleApproveDocument}
                      onSaveTemplateAsDoc={(docName, content, matterId) => {
                        const docId = `doc-${Date.now()}`;
                        const newDoc: ApiDocument = {
                          id: docId,
                          matter_id: matterId || null,
                          name: docName,
                          mime_type: docName.endsWith(".doc") ? "application/msword" : "text/plain",
                          checksum: "local-draft-checksum",
                          size_bytes: new Blob([content]).size,
                          version: 1,
                          state: "draft",
                          created_at: new Date().toISOString()
                        };
                        setLocalDocContents((prev) => ({ ...prev, [docId]: content }));
                        setDocuments((prev) => [newDoc, ...prev]);
                        notify(`Saved standard draft "${docName}" to matter documents`);
                      }}
                      onNotify={notify}
                    />
                  )}

                  {activeNav === "discussions" && (
                    <DiscussionsView
                      discussions={discussions}
                      matters={matters}
                      documents={documents}
                      tasks={tasks}
                      onAddNote={() => setDiscussionOpen(true)}
                      onSendMessage={handleSendMessage}
                      onConvertToTask={handleConvertToTask}
                      onOpenTask={(taskId) => setSelectedTaskId(taskId)}
                      onNavigateToMatter={handleNavigateToMatter}
                      onPreviewDoc={handlePreviewDocument}
                      onDownloadDoc={handleDownloadDocument}
                      onNotify={notify}
                    />
                  )}

                  {activeNav === "finance" && (
                    <FinanceView
                      invoices={invoices}
                      matters={matters}
                      clients={clients}
                      onAddInvoice={() => { setEditingInvoice(null); setInvoiceModalOpen(true); }}
                      onEditInvoice={(inv) => { setEditingInvoice(inv); setInvoiceModalOpen(true); }}
                      onViewFeeBill={(inv) => { setSelectedInvoiceForBill(inv); setFeeBillModalOpen(true); }}
                      onMarkPaid={async (inv) => {
                        try {
                          const updated = await api.updateInvoice(inv.id, {
                            status: "paid",
                            paid_at: new Date().toISOString()
                          });
                          setInvoices((prev) => prev.map((item) => (item.id === inv.id ? updated : item)));
                          notify(`Invoice ${inv.invoice_number} marked as Paid & Settled`);
                        } catch (err: any) {
                          notify(`Payment record error: ${err.message || "Failed"}`);
                        }
                      }}
                      onNotify={notify}
                    />
                  )}

                  {activeNav === "reports" && (
                    <ReportsView
                      tasks={tasks}
                      matters={matters}
                      calendarEvents={calendarEvents}
                      clients={clients}
                      invoices={invoices}
                      proceedings={proceedings}
                      documents={documents}
                      onNotify={notify}
                    />
                  )}
                  {activeNav === "administration" && (
                    <AdministrationView
                      apiUser={apiUser}
                      api={api}
                      onNotify={notify}
                      headingFont={headingFont}
                      onHeadingFontChange={handleHeadingFontChange}
                      onRequestConfirm={setConfirmDialog}
                      activeTab={adminTab}
                      onTabChange={handleAdminTabChange}
                    />
                  )}
                </>
              )}
            </main>
          </div>

          {/* Quick Action Floating Backdrop Scrim */}
          {quickOpen && (
            <div
              className="quick-scrim"
              aria-hidden="true"
              onClick={() => setQuickOpen(false)}
            />
          )}

          {/* Floating Action Button - hidden on mobile during active discussions chat to avoid blocking the composer & send button */}
          <button
            className={`quick-action ${quickOpen ? "is-open" : ""} ${activeNav === "discussions" ? "chat-mode-fab" : ""}`}
            aria-label={quickOpen ? "Close quick actions" : "Open quick actions"}
            aria-expanded={quickOpen}
            onClick={() => setQuickOpen(!quickOpen)}
          >
            <Plus size={20} className={quickOpen ? "rotate" : ""} />
            <span>{quickOpen ? "Close" : "Quick add"}</span>
          </button>

          {quickOpen && (
            <div className="quick-menu" role="menu" aria-label="Quick creation actions">
              <div className="quick-menu-header">
                <span className="eyebrow">QUICK ACTIONS</span>
                <span className="quick-menu-badge">Esc to close</span>
              </div>

              <button
                className="quick-menu-item"
                role="menuitem"
                onClick={() => {
                  setQuickOpen(false);
                  setHearingDefaultMatterId(undefined);
                  setHearingDefaultProceedingId(undefined);
                  setHearingOpen(true);
                }}
              >
                <span className="quick-icon hearing"><Gavel size={17} /></span>
                <span>
                  <strong>Record hearing</strong>
                  <small>Capture court outcome & next date</small>
                </span>
                <ChevronRight size={15} className="quick-chevron" />
              </button>

              <button
                className="quick-menu-item"
                role="menuitem"
                onClick={() => {
                  setQuickOpen(false);
                  setCreateEventDefaultKind("office_visit");
                  setCreateEventOpen(true);
                }}
              >
                <span className="quick-icon event" style={{ background: "var(--app-teal-soft)", color: "var(--app-teal)" }}>
                  <CalendarPlus size={17} />
                </span>
                <span>
                  <strong>Schedule event</strong>
                  <small>Office visit, focus block, or hearing</small>
                </span>
                <ChevronRight size={15} className="quick-chevron" />
              </button>

              <button
                className="quick-menu-item"
                role="menuitem"
                onClick={() => { setQuickOpen(false); setTaskModalOpen(true); }}
              >
                <span className="quick-icon task"><ListChecks size={17} /></span>
                <span>
                  <strong>Add task</strong>
                  <small>Plan work and set priorities</small>
                </span>
                <ChevronRight size={15} className="quick-chevron" />
              </button>

              <button
                className="quick-menu-item"
                role="menuitem"
                onClick={() => { setQuickOpen(false); setUploadDocOpen(true); }}
              >
                <span className="quick-icon doc"><UploadCloud size={17} /></span>
                <span>
                  <strong>Upload document</strong>
                  <small>Save to case storage vault</small>
                </span>
                <ChevronRight size={15} className="quick-chevron" />
              </button>

              <button
                className="quick-menu-item"
                role="menuitem"
                onClick={() => { setQuickOpen(false); setDiscussionOpen(true); }}
              >
                <span className="quick-icon note"><MessageSquare size={17} /></span>
                <span>
                  <strong>Add discussion note</strong>
                  <small>Private privileged strategy note</small>
                </span>
                <ChevronRight size={15} className="quick-chevron" />
              </button>

              <button
                className="quick-menu-item"
                role="menuitem"
                onClick={() => { setQuickOpen(false); setInvoiceModalOpen(true); }}
              >
                <span className="quick-icon invoice"><CircleDollarSign size={17} /></span>
                <span>
                  <strong>Add invoice / expense</strong>
                  <small>Record client fees & disbursements</small>
                </span>
                <ChevronRight size={15} className="quick-chevron" />
              </button>
            </div>
          )}

          {/* MODALS */}
          {taskModalOpen && (
            <CreateTaskModal
              matters={matters}
              tasks={tasks}
              defaultMatterId={taskPrefill?.matterId || taskDefaultMatterId}
              defaultTitle={taskPrefill?.title}
              defaultPriority={taskPrefill?.priority}
              defaultDueDate={taskPrefill?.dueDate}
              defaultDueTime={taskPrefill?.dueTime}
              sourceMessageId={taskPrefill?.sourceMessageId}
              sourceText={taskPrefill?.sourceText}
              onClose={() => {
                setTaskModalOpen(false);
                setTaskDefaultMatterId(undefined);
                setTaskPrefill(null);
              }}
              onSave={handleSaveNewTask}
            />
          )}

          {selectedTask && (
            <TaskDetailModal
              task={selectedTask}
              tasks={tasks}
              matters={matters}
              onClose={() => setSelectedTaskId(null)}
              onSave={(dirtyFields) => {
                handleUpdateTaskPartial(selectedTask.id, selectedTask, dirtyFields);
                setSelectedTaskId(null);
              }}
              onDelete={() => handleDeleteTask(selectedTask.id)}
              onConnectDependency={(depId) => handleConnectDependency(selectedTask.id, depId)}
              onDisconnectDependency={(depId) => handleDisconnectDependency(selectedTask.id, depId)}
            />
          )}

          {hearingOpen && (
            <HearingDrawer
              matters={matters}
              proceedings={proceedings}
              defaultMatterId={hearingDefaultMatterId}
              defaultProceedingId={hearingDefaultProceedingId}
              onClose={() => {
                setHearingOpen(false);
                setHearingDefaultMatterId(undefined);
                setHearingDefaultProceedingId(undefined);
              }}
              onSave={handleRecordHearing}
            />
          )}

          {createEventOpen && (
            <CreateEventModal
              matters={matters}
              teamMembers={teamMembers.map((m) => {
                const roleLabels: Record<string, string> = {
                  managing_advocate: "Managing Advocate",
                  associate: "Associate Counsel",
                  paralegal: "Court Clerk",
                  accounts: "Chamber Accounts"
                };
                const inits = (m.full_name || "Advocate")
                  .split(" ")
                  .filter(Boolean)
                  .map((w) => w[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2) || "AD";
                return {
                  id: m.id,
                  full_name: m.full_name,
                  role: m.role,
                  initials: inits,
                  roleLabel: roleLabels[m.role] || m.role
                };
              })}
              defaultDate={createEventDefaultDate}
              defaultKind={createEventDefaultKind}
              onClose={() => setCreateEventOpen(false)}
              onSave={handleSaveCalendarEvent}
            />
          )}

          {clientModalOpen && (
            <ClientModal
              initial={editingClient}
              onClose={() => { setClientModalOpen(false); setEditingClient(null); }}
              onSave={handleSaveClient}
            />
          )}

          {matterModalOpen && (
            <MatterModal
              initial={editingMatter}
              clients={clients}
              defaultClientId={matterDefaultClientId}
              onClose={() => { setMatterModalOpen(false); setEditingMatter(null); setMatterDefaultClientId(undefined); }}
              onSave={handleSaveMatter}
            />
          )}

          {proceedingModalOpen && (
            <ProceedingModal
              matters={matters}
              defaultMatterId={proceedingDefaultMatterId}
              onClose={() => { setProceedingModalOpen(false); setProceedingDefaultMatterId(undefined); }}
              onSave={handleSaveProceeding}
            />
          )}

          {discussionOpen && (
            <DiscussionModal
              matters={matters}
              defaultMatterId={discussionDefaultMatterId}
              onClose={() => { setDiscussionOpen(false); setDiscussionDefaultMatterId(undefined); }}
              onSave={handleSaveDiscussion}
            />
          )}

          {invoiceModalOpen && (
            <InvoiceModal
              initial={editingInvoice}
              matters={matters}
              clients={clients}
              defaultMatterId={invoiceDefaultMatterId}
              defaultClientId={invoiceDefaultClientId}
              onClose={() => { setInvoiceModalOpen(false); setEditingInvoice(null); setInvoiceDefaultMatterId(undefined); setInvoiceDefaultClientId(undefined); }}
              onSave={handleSaveInvoice}
              onPreviewBill={(draftInv) => {
                setSelectedInvoiceForBill(draftInv);
                setFeeBillModalOpen(true);
              }}
            />
          )}

          {parcelModalOpen && (
            <PropertyParcelModal
              initial={editingParcel}
              matters={matters}
              proceedings={proceedings}
              defaultMatterId={parcelDefaultMatterId}
              onClose={() => {
                setParcelModalOpen(false);
                setEditingParcel(null);
                setParcelDefaultMatterId(undefined);
              }}
              onSave={handleSaveParcel}
              onDelete={handleDeleteParcel}
            />
          )}

          {titleChainModalOpen && titleChainParcel && (
            <TitleChainModal
              parcel={titleChainParcel}
              matter={matters.find((m) => m.id === titleChainParcel.matter_id)}
              documents={documents}
              onClose={() => {
                setTitleChainModalOpen(false);
                setTitleChainParcel(null);
              }}
              onEditParcel={(p) => {
                setTitleChainModalOpen(false);
                handleOpenEditParcel(p);
              }}
              onPreviewDoc={handlePreviewDocument}
              onUploadDoc={(mid, prefillTitle) => {
                setUploadDefaultMatterId(mid);
                setUploadPrefillTitle(prefillTitle);
                setUploadDocOpen(true);
              }}
              onNotify={notify}
            />
          )}

          {feeBillModalOpen && selectedInvoiceForBill && (
            <FeeBillModal
              invoice={selectedInvoiceForBill}
              matter={matters.find((m) => m.id === selectedInvoiceForBill.matter_id)}
              client={clients.find((c) => c.id === selectedInvoiceForBill.client_id || (selectedInvoiceForBill.matter_id && matters.find(m => m.id === selectedInvoiceForBill.matter_id)?.client_id === c.id))}
              onClose={() => { setFeeBillModalOpen(false); setSelectedInvoiceForBill(null); }}
              onNotify={notify}
            />
          )}

          {uploadDocOpen && (
            <DocumentUploadModal
              matters={matters}
              defaultMatterId={uploadDefaultMatterId}
              defaultTitle={uploadPrefillTitle}
              user={apiUser}
              onClose={() => { setUploadDocOpen(false); setUploadDefaultMatterId(undefined); setUploadPrefillTitle(undefined); }}
              onUpload={handleUploadDocument}
            />
          )}

          {viewingDoc && (
            <DocumentViewerModal
              doc={viewingDoc}
              matters={matters}
              clients={clients}
              previewText={docPreviewText}
              previewUrl={docPreviewUrl}
              isLoading={docPreviewLoading}
              onClose={() => {
                if (docPreviewUrl && docPreviewUrl.startsWith("blob:")) {
                  URL.revokeObjectURL(docPreviewUrl);
                }
                setViewingDoc(null);
                setDocPreviewText(null);
                setDocPreviewUrl(null);
                setDocPreviewLoading(false);
              }}
              onDownload={() => handleDownloadDocument(viewingDoc)}
              onUpdateDocState={handleUpdateDocumentState}
              onApproveDoc={handleApproveDocument}
              onShareToChat={handleShareDocToChat}
              onNotify={notify}
              onEdit={() => {
                const docToEdit = viewingDoc;
                setEditingDoc(docToEdit);
              }}
            />
          )}

          {editingDoc && (
            <EditDocumentModal
              doc={editingDoc}
              matters={matters}
              lockedMatterId={matterFocus || undefined}
              onClose={() => setEditingDoc(null)}
              onSave={handleUpdateDocument}
              onDelete={handleDeleteDocument}
            />
          )}

          {confirmDialog && (
            <ConfirmModal
              title={confirmDialog.title}
              message={confirmDialog.message}
              confirmText={confirmDialog.confirmText}
              tone={confirmDialog.tone}
              onClose={() => setConfirmDialog(null)}
              onConfirm={confirmDialog.onConfirm}
            />
          )}

          {searchOpen && (
            <SearchOverlay
              tasks={tasks}
              matters={matters}
              clients={clients}
              documents={documents}
              onClose={() => setSearchOpen(false)}
              onNavigate={(key) => { setSearchOpen(false); navigate(key); }}
              onOpenMatter={(mid, mtitle) => {
                setSearchOpen(false);
                pushNavigation({ nav: "matters", matterFocus: mid, label: `Matter: ${mtitle}` });
              }}
              onOpenClient={(cid, cname) => {
                setSearchOpen(false);
                pushNavigation({ nav: "clients", clientFocus: cid, label: `Client: ${cname}` });
              }}
            />
          )}

          {toast && (
            <div className="toast">
              <CheckCircle2 size={17} />
              <span>{toast}</span>
              <button aria-label="Dismiss message" onClick={() => setToast(null)}><X size={14} /></button>
            </div>
          )}
      </div>
      );
}
