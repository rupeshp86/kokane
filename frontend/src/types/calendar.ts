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
