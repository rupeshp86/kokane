import type { PracticeAreaKey, PracticeAreaDefinition } from "../types";

export const PRACTICE_AREA_CONFIG: Record<PracticeAreaKey, PracticeAreaDefinition> = {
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

export interface MatterStatusInfo {
  key: string;
  label: string;
  tone: "teal" | "gold" | "coral" | "slate" | "indigo" | "green";
  icon: string;
  description: string;
}

export const MATTER_STATUS_OPTIONS: MatterStatusInfo[] = [
  { key: "active", label: "Active", tone: "teal", icon: "●", description: "Currently running and actively progressing" },
  { key: "pending", label: "Pending", tone: "gold", icon: "⏳", description: "Listed on cause list or awaiting procedural date" },
  { key: "blocked", label: "Blocked / Stayed", tone: "coral", icon: "⛔", description: "Stayed by higher court, injunction objection, or awaiting records" },
  { key: "deprioritised", label: "Pick Later / Deprioritised", tone: "slate", icon: "⏸", description: "Deferred for future chamber review or low priority" },
  { key: "on_hold", label: "On Hold", tone: "slate", icon: "⏸", description: "Awaiting client instructions, settlement talks, or fee clearance" },
  { key: "completed", label: "Completed / Disposed", tone: "teal", icon: "✓", description: "Decreed, final judgment delivered, or matter concluded" },
  { key: "closed", label: "Closed", tone: "slate", icon: "✓", description: "File closed and archived" },
  { key: "archived", label: "Archived", tone: "slate", icon: "📦", description: "Moved to permanent record archive" },
];

export function getMatterStatusMeta(status?: string): MatterStatusInfo {
  if (!status) return MATTER_STATUS_OPTIONS[0];
  const s = status.toLowerCase().replace(/[\s\-_]+/g, "");
  if (s === "pending" || s === "waiting" || s === "listed") return MATTER_STATUS_OPTIONS[1];
  if (s === "blocked" || s === "stayed" || s === "stay") return MATTER_STATUS_OPTIONS[2];
  if (s === "deprioritised" || s === "picklater" || s === "deferred") return MATTER_STATUS_OPTIONS[3];
  if (s === "onhold" || s === "hold" || s === "paused") return MATTER_STATUS_OPTIONS[4];
  if (s === "completed" || s === "disposed" || s === "decreed" || s === "done") return MATTER_STATUS_OPTIONS[5];
  if (s === "closed") return MATTER_STATUS_OPTIONS[6];
  if (s === "archived") return MATTER_STATUS_OPTIONS[7];
  return MATTER_STATUS_OPTIONS[0];
}

