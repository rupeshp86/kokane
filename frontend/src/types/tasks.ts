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

export type TaskDraft = Omit<Task, "id" | "age">;
