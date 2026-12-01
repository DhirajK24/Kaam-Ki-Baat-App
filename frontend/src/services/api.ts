import type {
  AppConfigResponse,
  Application,
  EmployerDashboardResponse,
  Job,
  JobsListResponse,
  LanguageCode,
  ProfileResponse,
  RoleType,
  VoiceParseResponse,
  WorkerDashboardResponse,
} from "../types/api";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) {
        detail = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
      }
    } catch {
      // ignore non-json error body
    }
    throw new ApiError(detail, res.status);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getConfig: () => request<AppConfigResponse>("/config"),

  getSession: () =>
    request<{ authenticated: boolean; profile: ProfileResponse | null }>("/auth/session"),

  createDemoSession: (payload: {
    role: RoleType;
    preferred_language: LanguageCode;
    name?: string;
    city?: string;
    persona_user_id?: number;
  }) =>
    request<{ authenticated: boolean; profile: ProfileResponse }>("/auth/demo-session", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  logout: () => request<{ authenticated: boolean }>("/auth/logout", { method: "POST" }),

  getProfile: () => request<ProfileResponse>("/profile"),

  updateProfile: (payload: Record<string, unknown>) =>
    request<ProfileResponse>("/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  switchRole: (role: RoleType) =>
    request<ProfileResponse>("/profile/switch-role", {
      method: "POST",
      body: JSON.stringify({ role }),
    }),

  listJobs: (params: Record<string, string | number | boolean | undefined | null>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") {
        qs.set(k, String(v));
      }
    }
    const queryStr = qs.toString();
    return request<JobsListResponse>(`/jobs${queryStr ? `?${queryStr}` : ""}`);
  },

  getJob: (jobId: number) => request<Job>(`/jobs/${jobId}`),

  createJob: (payload: Record<string, unknown>) =>
    request<Job>("/jobs", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateJob: (jobId: number, payload: Record<string, unknown>) =>
    request<Job>(`/jobs/${jobId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  pauseJob: (jobId: number) => request<Job>(`/jobs/${jobId}/pause`, { method: "POST" }),
  reopenJob: (jobId: number) => request<Job>(`/jobs/${jobId}/reopen`, { method: "POST" }),
  closeJob: (jobId: number) => request<Job>(`/jobs/${jobId}/close`, { method: "POST" }),

  parseVoiceSearch: (text: string, language: LanguageCode) =>
    request<VoiceParseResponse>("/voice/parse-search", {
      method: "POST",
      body: JSON.stringify({ text, language }),
    }),

  parseVoiceJob: (text: string, language: LanguageCode) =>
    request<VoiceParseResponse>("/voice/parse-job", {
      method: "POST",
      body: JSON.stringify({ text, language }),
    }),

  matchJobs: (payload: Record<string, unknown>) =>
    request<JobsListResponse>("/jobs/match", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  applyForJob: (
    jobId: number,
    payload: {
      applicant_name?: string;
      contact_phone?: string;
      availability_date?: string;
      message?: string;
    }
  ) =>
    request<Application>(`/jobs/${jobId}/apply`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMyApplications: () => request<{ items: Application[] }>("/applications"),

  getJobApplicants: (jobId: number) =>
    request<{ items: Application[] }>(`/employer/jobs/${jobId}/applications`),

  updateApplicationStatus: (applicationId: number, status: "under_review" | "accepted" | "rejected") =>
    request<Application>(`/applications/${applicationId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  withdrawApplication: (applicationId: number) =>
    request<Application>(`/applications/${applicationId}/withdraw`, {
      method: "POST",
    }),

  getSavedJobs: () => request<{ items: Job[] }>("/saved-jobs"),
  saveJob: (jobId: number) => request<{ saved: boolean }>(`/saved-jobs/${jobId}`, { method: "POST" }),
  unsaveJob: (jobId: number) =>
    request<{ saved: boolean }>(`/saved-jobs/${jobId}`, { method: "DELETE" }),

  getWorkerDashboard: () => request<WorkerDashboardResponse>("/dashboard/worker"),
  getEmployerDashboard: () => request<EmployerDashboardResponse>("/dashboard/employer"),

  logEvent: (event_type: string, metadata?: Record<string, unknown>) =>
    request<{ recorded: boolean }>("/analytics/event", {
      method: "POST",
      body: JSON.stringify({ event_type, metadata }),
    }).catch(() => ({ recorded: false })),
};
