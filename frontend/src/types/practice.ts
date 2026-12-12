export type PracticeAreaKey =
  | "Civil litigation"
  | "Criminal / Bail"
  | "Family / Succession"
  | "Revenue / Land"
  | "Property documentation"
  | "Commercial / Arbitration";

export interface PracticeAreaDefinition {
  name: PracticeAreaKey;
  caseTypes: string[];
  stages: string[];
  defaultCourtForum: string;
}

export interface StageRequirementInfo {
  rule: string;
  objective: string;
  requirements: string[];
  triggerNext: string;
  recommendedDocs?: string[];
  keyFieldsToUpdate?: Array<{
    field: "case_number" | "court_forum" | "next_date" | "next_action";
    label: string;
    placeholder?: string;
  }>;
}

export type StandardLegalFormat = {
  id: string;
  title: string;
  titleMarathi?: string;
  category: "Litigation & Civil" | "Criminal & Bail" | "Land & Revenue" | "Property & Conveyancing" | "Notices & Affidavits" | "Chamber Uploads" | string;
  statute: string;
  forum: string;
  forumMarathi?: string;
  description: string;
  descriptionMarathi?: string;
  templateText: string;
  templateTextMarathi?: string;
  isCustom?: boolean;
  uploadedAt?: string;
  fileName?: string;
  fileData?: string;
  fileSize?: number;
  mimeType?: string;
};
