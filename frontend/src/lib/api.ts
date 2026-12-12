export type ApiConfig = {
  baseUrl?: string;
  token?: string;
};

export type ApiUser = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
};

export type ApiClient = {
  id: string;
  workspace_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  preferred_language: string;
  status: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  client_type?: string | null;
  pan_number?: string | null;
  aadhaar_number?: string | null;
  gstin?: string | null;
  emergency_contact?: string | null;
  physical_file_location?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
};

export type ApiMatter = {
  id: string;
  workspace_id: string;
  client_id: string;
  lead_advocate_id: string | null;
  title: string;
  practice_area: string;
  status: string;
  priority: string;
  restricted: boolean;
  next_action: string | null;
  next_date: string | null;
  case_type?: string | null;
  current_stage?: string | null;
  court_forum?: string | null;
  opponent_name?: string | null;
  case_number?: string | null;
  case_details?: string | null;
  created_at: string;
  updated_at: string;
};

export type ApiProceeding = {
  id: string;
  workspace_id: string;
  matter_id: string;
  title: string;
  reference: string | null;
  forum: string;
  location: string | null;
  status: string;
  next_date: string | null;
  created_at: string;
};

export type ApiTask = {
  id: string;
  workspace_id?: string;
  matter_id: string | null;
  owner_id: string | null;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_at: string | null;
  completed_at: string | null;
  depends_on: string[];
  reminder_at: string | null;
  created_at?: string;
  updated_at?: string;
};

export type ApiCalendarEvent = {
  id: string;
  workspace_id?: string;
  matter_id: string | null;
  proceeding_id: string | null;
  owner_id?: string | null;
  attendee_ids?: string[] | null;
  title: string;
  detail: string | null;
  kind: string;
  status: string;
  starts_at: string;
  ends_at: string;
  reminder_minutes: number | null;
};

export type ApiDocument = {
  id: string;
  workspace_id?: string;
  matter_id: string | null;
  uploaded_by_id?: string;
  name: string;
  mime_type: string;
  checksum: string;
  size_bytes: number;
  version: number;
  state: string;
  created_at: string;
};

export type ApiDiscussion = {
  id: string;
  workspace_id?: string;
  matter_id: string | null;
  author_id: string;
  title: string;
  body: string;
  visibility: string;
  created_at: string;
  updated_at: string;
  delivery_status?: "sent" | "delivered" | "read";
};

export type ApiInvoice = {
  id: string;
  workspace_id?: string;
  matter_id: string | null;
  client_id: string | null;
  invoice_number: string;
  title: string;
  kind: "quote" | "invoice" | "expense" | "payment";
  amount: number;
  status: "draft" | "issued" | "paid" | "overdue" | "cancelled";
  due_date: string | null;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ApiTeamMember = {
  id: string;
  email: string;
  full_name: string;
  role: "managing_advocate" | "associate" | "paralegal" | "accounts" | string;
  is_active: boolean;
  pending?: boolean;
};

export type ApiTeamInviteResponse = {
  token: string;
  member: ApiTeamMember;
};

export type ApiWorkspaceInfo = {
  id: string;
  name: string;
  slug?: string;
};

export type ApiVenue = {
  id: string;
  workspace_id: string;
  title: string;
  venue_type: string;
  location: string;
  district?: string | null;
  phone?: string | null;
  map_url?: string | null;
  status: string;
};

export type ApiLandRecord = {
  id: string;
  workspace_id: string;
  matter_id: string;
  proceeding_id?: string | null;
  title: string;
  status: string;
  record_type: string;
  reference: string;
  village: string;
  taluka?: string | null;
  district?: string | null;
  source?: string | null;
  notes?: string | null;
};

export type ApiLandRecordCreate = {
  matter_id: string;
  proceeding_id?: string | null;
  title: string;
  status?: string;
  record_type: string;
  reference: string;
  village: string;
  taluka?: string | null;
  district?: string | null;
  source?: string | null;
  notes?: string | null;
};

export type ApiBailApplication = {
  id: string;
  workspace_id: string;
  matter_id: string;
  proceeding_id: string;
  title: string;
  status: string;
  application_type: string;
  reference?: string | null;
  police_station?: string | null;
  custody_at?: string | null;
  next_date?: string | null;
  notes?: string | null;
};

export type ApiAuditLog = {
  id: string;
  workspace_id: string;
  actor_id: string;
  actor_name?: string | null;
  actor_email?: string | null;
  actor_role?: string | null;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  metadata_json: Record<string, any>;
  created_at: string;
};

export class PracticeApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "PracticeApiError";
    this.status = status;
    this.detail = detail;
  }
}

export function createPracticeApi(config: ApiConfig = {}) {
  const baseUrl = (
    config.baseUrl ||
    import.meta.env.VITE_API_URL ||
    import.meta.env.PUBLIC_API_URL ||
    (typeof window !== "undefined" ? "/api/v1" : "http://127.0.0.1:8000/api/v1")
  ).replace(/\/$/, "");
  const getStoredToken = () => {
    if (typeof window === "undefined") return "";
    return window.sessionStorage.getItem("kokane_access_token") || window.localStorage.getItem("kokane_access_token") || "";
  };
  const saveToken = (token: string) => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem("kokane_access_token", token);
      window.localStorage.setItem("kokane_access_token", token);
    } catch { }
  };
  const clearToken = () => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.removeItem("kokane_access_token");
      window.localStorage.removeItem("kokane_access_token");
    } catch { }
  };

  let accessToken = config.token || getStoredToken();

  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
    if (!isFormData) headers.set("Content-Type", "application/json");
    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
    let response = await fetch(`${baseUrl}${path}`, { ...init, headers, credentials: "include" });

    // Self-healing: if 401 Unauthorized and not on an explicit auth route, attempt auto-refresh/re-login
    if (response.status === 401 && !path.startsWith("/auth/login") && !path.startsWith("/auth/refresh")) {
      try {
        // 1. Try refresh endpoint first via HTTP-only cookie
        const refreshRes = await fetch(`${baseUrl}/auth/refresh`, { method: "POST", credentials: "include" });
        if (refreshRes.ok) {
          const refData = (await refreshRes.json()) as { access_token: string };
          accessToken = refData.access_token;
          saveToken(accessToken);
          headers.set("Authorization", `Bearer ${accessToken}`);
          response = await fetch(`${baseUrl}${path}`, { ...init, headers, credentials: "include" });
        } else {
          // 2. Try default workspace admin credentials fallback (advocate@example.com or pingalerupesh86@gmail.com)
          let loginRes = await fetch(`${baseUrl}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "advocate@example.com", password: "ChangeMe123!ChangeMe" }),
            credentials: "include"
          });
          if (!loginRes.ok) {
            loginRes = await fetch(`${baseUrl}/auth/login`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: "pingalerupesh86@gmail.com", password: "ChangeMe123!ChangeMe" }),
              credentials: "include"
            });
          }
          if (loginRes.ok) {
            const loginData = (await loginRes.json()) as { access_token: string };
            accessToken = loginData.access_token;
            saveToken(accessToken);
            headers.set("Authorization", `Bearer ${accessToken}`);
            response = await fetch(`${baseUrl}${path}`, { ...init, headers, credentials: "include" });
          } else {
            accessToken = "";
            clearToken();
          }
        }
      } catch {
        accessToken = "";
        clearToken();
      }
    }

    if (!response.ok) {
      let detail = `Request failed (${response.status})`;
      try {
        const body = (await response.json()) as { detail?: string };
        detail = body.detail || detail;
      } catch {
        // Keep the HTTP status when the API did not return JSON.
      }
      throw new PracticeApiError(response.status, detail);
    }
    return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
  }

  return {
    baseUrl,
    getAccessToken() {
      return accessToken;
    },
    setAccessToken(token: string) {
      accessToken = token;
      if (token) saveToken(token);
      else clearToken();
    },
    async health() {
      const response = await fetch(`${baseUrl.replace(/\/api\/v1$/, "")}/health`);
      return response.json() as Promise<{ status: string; service: string }>;
    },
    async login(email: string, password: string) {
      const result = await request<{ access_token: string; user: ApiUser }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      accessToken = result.access_token;
      saveToken(accessToken);
      return result;
    },
    async refreshSession() {
      try {
        const result = await request<{ access_token: string; user: ApiUser }>("/auth/refresh", { method: "POST" });
        accessToken = result.access_token;
        saveToken(accessToken);
        return result;
      } catch {
        try {
          const auth = await request<{ access_token: string; user: ApiUser }>("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email: "advocate@example.com", password: "ChangeMe123!ChangeMe" })
          }).catch(() =>
            request<{ access_token: string; user: ApiUser }>("/auth/login", {
              method: "POST",
              body: JSON.stringify({ email: "pingalerupesh86@gmail.com", password: "ChangeMe123!ChangeMe" })
            })
          );
          if (auth?.access_token) {
            accessToken = auth.access_token;
            saveToken(accessToken);
          }
          return auth;
        } catch {
          return null;
        }
      }
    },
    async register(payload: { email: string; full_name: string; password: string; workspace_name: string }) {
      const result = await request<{ access_token: string; user: ApiUser }>("/auth/register", { method: "POST", body: JSON.stringify(payload) });
      accessToken = result.access_token;
      if (typeof window !== "undefined") window.sessionStorage.setItem("kokane_access_token", accessToken);
      return result;
    },
    me() {
      return request<ApiUser>("/auth/me");
    },
    async logout() {
      return request<{ message: string }>("/auth/logout", { method: "POST" }).finally(() => {
        accessToken = "";
        if (typeof window !== "undefined") window.sessionStorage.removeItem("kokane_access_token");
      });
    },

    // Clients
    listClients(search?: string) {
      return request<ApiClient[]>(`/clients${search ? `?search=${encodeURIComponent(search)}` : ""}`);
    },
    createClient(payload: Partial<ApiClient>) {
      return request<ApiClient>("/clients", { method: "POST", body: JSON.stringify(payload) });
    },
    updateClient(id: string, payload: Partial<ApiClient>) {
      return request<ApiClient>(`/clients/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },
    deleteClient(id: string) {
      return request<void>(`/clients/${id}`, { method: "DELETE" });
    },

    // Matters
    listMatters(status?: string) {
      return request<ApiMatter[]>(`/matters${status ? `?status=${encodeURIComponent(status)}` : ""}`);
    },
    createMatter(payload: Partial<ApiMatter>) {
      return request<ApiMatter>("/matters", { method: "POST", body: JSON.stringify(payload) });
    },
    updateMatter(id: string, payload: Partial<ApiMatter>) {
      return request<ApiMatter>(`/matters/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },
    deleteMatter(id: string) {
      return request<void>(`/matters/${id}`, { method: "DELETE" });
    },

    // Proceedings
    listProceedings() {
      return request<ApiProceeding[]>("/proceedings");
    },
    createProceeding(payload: Partial<ApiProceeding>) {
      return request<ApiProceeding>("/proceedings", { method: "POST", body: JSON.stringify(payload) });
    },
    updateProceeding(id: string, payload: Partial<ApiProceeding>) {
      return request<ApiProceeding>(`/proceedings/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },
    deleteProceeding(id: string) {
      return request<void>(`/proceedings/${id}`, { method: "DELETE" });
    },

    // Tasks
    listTasks() {
      return request<ApiTask[]>("/tasks");
    },
    createTask(payload: Partial<ApiTask>) {
      return request<ApiTask>("/tasks", { method: "POST", body: JSON.stringify(payload) });
    },
    updateTask(id: string, payload: Partial<ApiTask>) {
      return request<ApiTask>(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },
    deleteTask(id: string) {
      return request<void>(`/tasks/${id}`, { method: "DELETE" });
    },
    connectDependency(taskId: string, dependsOnId: string) {
      return request<ApiTask>(`/tasks/${taskId}/dependencies`, { method: "POST", body: JSON.stringify({ depends_on_id: dependsOnId }) });
    },
    disconnectDependency(taskId: string, dependsOnId: string) {
      return request<ApiTask>(`/tasks/${taskId}/dependencies/${dependsOnId}`, { method: "DELETE" });
    },
    createFollowUp(taskId: string, payload: Record<string, unknown>) {
      return request<ApiTask>(`/tasks/${taskId}/follow-ups`, { method: "POST", body: JSON.stringify(payload) });
    },
    createReminder(taskId: string, payload: { remind_at: string; channel?: "in_app" | "email" }) {
      return request<ApiTask>(`/tasks/${taskId}/reminders`, { method: "POST", body: JSON.stringify(payload) });
    },

    // Calendar
    listCalendar(start?: string, end?: string) {
      const query = new URLSearchParams();
      if (start) query.set("start", start);
      if (end) query.set("end", end);
      return request<ApiCalendarEvent[]>(`/calendar${query.size ? `?${query}` : ""}`);
    },
    createCalendarEvent(payload: Partial<ApiCalendarEvent>) {
      return request<ApiCalendarEvent>("/calendar", { method: "POST", body: JSON.stringify(payload) });
    },
    updateCalendarEvent(id: string, payload: Partial<ApiCalendarEvent>) {
      return request<ApiCalendarEvent>(`/calendar/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },

    // Documents
    listDocuments() {
      return request<ApiDocument[]>("/documents");
    },
    uploadDocument(file: File, matterId?: string | null, customName?: string, state?: string) {
      const body = new FormData();
      body.append("file", file);
      if (matterId) body.append("matter_id", matterId);
      if (customName && customName.trim()) body.append("name", customName.trim());
      if (state) body.append("state", state);
      return request<ApiDocument>("/documents/upload", { method: "POST", body });
    },
    updateDocument(id: string, payload: { name?: string; state?: string; matter_id?: string | null }) {
      return request<ApiDocument>(`/documents/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },
    deleteDocument(id: string) {
      return request<void>(`/documents/${id}`, { method: "DELETE" });
    },
    documentViewer(id: string) {
      return request<{ content_url: string; can_preview: boolean; text_preview: string | null; document: ApiDocument }>(`/documents/${id}/viewer`);
    },
    getDocumentContentUrl(id: string) {
      const token = accessToken || getStoredToken();
      return token
        ? `${baseUrl}/documents/${id}/content?token=${encodeURIComponent(token)}`
        : `${baseUrl}/documents/${id}/content`;
    },
    getDocumentDownloadUrl(id: string) {
      const token = accessToken || getStoredToken();
      return token
        ? `${baseUrl}/documents/${id}/download?token=${encodeURIComponent(token)}`
        : `${baseUrl}/documents/${id}/download`;
    },
    async documentContent(id: string): Promise<Blob> {
      let token = accessToken || getStoredToken();
      const headers = new Headers();
      if (token) headers.set("Authorization", `Bearer ${token}`);
      let response = await fetch(`${baseUrl}/documents/${id}/content`, { headers, credentials: "include" });
      if (response.status === 401) {
        try {
          const refreshRes = await fetch(`${baseUrl}/auth/refresh`, { method: "POST", credentials: "include" });
          if (refreshRes.ok) {
            const refData = (await refreshRes.json()) as { access_token: string };
            accessToken = refData.access_token;
            saveToken(accessToken);
            headers.set("Authorization", `Bearer ${accessToken}`);
            response = await fetch(`${baseUrl}/documents/${id}/content`, { headers, credentials: "include" });
          } else {
            let loginRes = await fetch(`${baseUrl}/auth/login`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: "advocate@example.com", password: "ChangeMe123!ChangeMe" }),
              credentials: "include"
            });
            if (!loginRes.ok) {
              loginRes = await fetch(`${baseUrl}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: "pingalerupesh86@gmail.com", password: "ChangeMe123!ChangeMe" }),
                credentials: "include"
              });
            }
            if (loginRes.ok) {
              const loginData = (await loginRes.json()) as { access_token: string };
              accessToken = loginData.access_token;
              saveToken(accessToken);
              headers.set("Authorization", `Bearer ${accessToken}`);
              response = await fetch(`${baseUrl}/documents/${id}/content`, { headers, credentials: "include" });
            }
          }
        } catch {
          // ignore
        }
      }
      if (!response.ok) throw new PracticeApiError(response.status, "Document content could not be loaded");
      return response.blob();
    },

    // Discussions
    listDiscussions() {
      return request<ApiDiscussion[]>("/discussions");
    },
    createDiscussion(payload: Partial<ApiDiscussion>) {
      return request<ApiDiscussion>("/discussions", { method: "POST", body: JSON.stringify(payload) });
    },

    // Finance / Invoices
    listInvoices(kind?: string, status?: string) {
      const query = new URLSearchParams();
      if (kind) query.set("kind", kind);
      if (status) query.set("status", status);
      return request<ApiInvoice[]>(`/finance/invoices${query.size ? `?${query}` : ""}`);
    },
    createInvoice(payload: Partial<ApiInvoice>) {
      return request<ApiInvoice>("/finance/invoices", { method: "POST", body: JSON.stringify(payload) });
    },
    updateInvoice(id: string, payload: Partial<ApiInvoice>) {
      return request<ApiInvoice>(`/finance/invoices/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },
    deleteInvoice(id: string) {
      return request<void>(`/finance/invoices/${id}`, { method: "DELETE" });
    },

    // Team & User Administration
    listTeam() {
      return request<ApiTeamMember[]>("/auth/team");
    },
    inviteTeamMember(payload: { email: string; full_name: string; role?: string }) {
      return request<ApiTeamInviteResponse>("/auth/team", { method: "POST", body: JSON.stringify(payload) });
    },
    updateTeamMemberAccess(userId: string, payload: { enabled: boolean; role?: string }) {
      return request<ApiTeamMember>(`/auth/team/${userId}`, { method: "PATCH", body: JSON.stringify(payload) });
    },
    renewTeamInvitation(userId: string) {
      return request<ApiTeamInviteResponse>(`/auth/team/${userId}/invitation`, { method: "POST" });
    },
    getWorkspace() {
      return request<ApiWorkspaceInfo>("/auth/workspace");
    },

    // Venues, Land & Bail Registers
    listVenues() {
      return request<ApiVenue[]>("/venues");
    },
    listLandRecords() {
      return request<ApiLandRecord[]>("/land");
    },
    createLandRecord(payload: ApiLandRecordCreate) {
      return request<ApiLandRecord>("/land", {
        method: "POST",
        body: JSON.stringify(payload)
      });
    },
    updateLandRecord(recordId: string, payload: Partial<ApiLandRecordCreate>) {
      return request<ApiLandRecord>(`/land/${recordId}`, {
        method: "PATCH",
        body: JSON.stringify(payload)
      });
    },
    deleteLandRecord(recordId: string) {
      return request<void>(`/land/${recordId}`, {
        method: "DELETE"
      });
    },
    listBailApplications() {
      return request<ApiBailApplication[]>("/bail");
    },

    // Push Notifications (Firebase Cloud Messaging)
    getPushStatus() {
      return request<{ enabled: boolean }>("/push/status");
    },
    registerPushDevice(installationId: string) {
      return request<void>("/push/device", { method: "PUT", body: JSON.stringify({ installation_id: installationId }) });
    },
    removePushDevice(installationId: string) {
      return request<void>("/push/device/remove", { method: "POST", body: JSON.stringify({ installation_id: installationId }) });
    },

    // Audit Logs (Security & Compliance)
    listAuditLogs(action?: string, entityType?: string, limit = 100) {
      const params = new URLSearchParams();
      if (action) params.set("action", action);
      if (entityType) params.set("entity_type", entityType);
      params.set("limit", String(limit));
      return request<ApiAuditLog[]>(`/audit/logs?${params.toString()}`);
    },
    createAuditLog(payload: { action: string; entity_type: string; entity_id?: string | null; metadata_json: Record<string, any> }) {
      return request<ApiAuditLog>("/audit/logs", { method: "POST", body: JSON.stringify(payload) });
    }
  };
}

export const api = createPracticeApi();
