import type { ApiCalendarEvent, ApiTask } from "../lib/api";
import type { CalendarEventRecord, Task } from "../types";
import { apiPriorityToUi, apiStatusToUi } from "../constants/navigation";

export function mapApiTask(task: ApiTask, mattersMap: Map<string, string>): Task {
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

export function mapApiEvent(event: ApiCalendarEvent, mattersMap: Map<string, string>): CalendarEventRecord {
  const starts = new Date(event.starts_at);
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
