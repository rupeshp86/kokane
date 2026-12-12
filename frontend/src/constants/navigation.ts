import {
  LayoutDashboard,
  CalendarClock,
  CalendarDays,
  ListChecks,
  Users,
  BriefcaseBusiness,
  FileText,
  ScrollText,
  MessageSquare,
  WalletCards,
  BarChart3,
  Settings2
} from "lucide-react";
import type { NavKey, Task } from "../types";

export const navGroups: { label: string; items: { key: NavKey; label: string; icon: typeof LayoutDashboard }[] }[] = [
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

export const apiStatusToUi: Record<string, Task["status"]> = {
  planned: "Planned",
  in_progress: "In progress",
  review: "Review",
  blocked: "Blocked",
  completed: "Completed"
};
export const apiPriorityToUi: Record<string, Task["priority"]> = {
  normal: "Normal",
  high: "High",
  critical: "Critical"
};
export const uiStatusToApi: Record<Task["status"], string> = {
  Planned: "planned",
  "In progress": "in_progress",
  Review: "review",
  Blocked: "blocked",
  Completed: "completed"
};
export const uiPriorityToApi: Record<Task["priority"], string> = {
  Normal: "normal",
  High: "high",
  Critical: "critical"
};
