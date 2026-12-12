export type NavKey =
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
