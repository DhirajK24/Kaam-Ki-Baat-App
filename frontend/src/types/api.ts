export type RoleType = "worker" | "employer";
export type LanguageCode = "hi-IN" | "mr-IN" | "en-IN";
export type WageFrequency = "daily" | "monthly" | "hourly";
export type EmploymentType = "daily" | "temporary" | "permanent";
export type JobStatus = "open" | "paused" | "closed";
export type ApplicationStatus = "applied" | "under_review" | "accepted" | "rejected" | "withdrawn";

export interface UserSummary {
  id: number;
  role: RoleType;
  name: string;
  phone?: string | null;
  preferred_language: LanguageCode;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  is_demo: boolean;
}

export interface WorkerProfile {
  skills: string;
  experience_years: number;
  expected_wage?: number | null;
  wage_frequency: WageFrequency;
  availability_date?: string | null;
  profile_description?: string | null;
}

export interface EmployerProfile {
  business_name: string;
  business_type: string;
  description?: string | null;
  city?: string | null;
}

export interface ProfileResponse {
  user: UserSummary;
  worker_profile?: WorkerProfile | null;
  employer_profile?: EmployerProfile | null;
}

export interface Job {
  id: number;
  employer_id: number;
  employer_name: string;
  employer_business_type: string;
  title: string;
  category: string;
  description: string;
  city: string;
  locality?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  wage_amount: number;
  wage_frequency: WageFrequency;
  employment_type: EmploymentType;
  vacancies: number;
  skills_required: string;
  experience_required?: string | null;
  start_date?: string | null;
  work_start_time?: string | null;
  work_end_time?: string | null;
  contact_info?: string | null;
  status: JobStatus;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  match_score?: number | null;
  match_reasons: string[];
  factor_scores: Record<string, number>;
  distance_km?: number | null;
  distance_type?: string | null;
  is_saved: boolean;
  has_applied: boolean;
  application_status?: ApplicationStatus | null;
  applicant_count?: number | null;
}

export interface JobsListResponse {
  items: Job[];
  alternatives: Job[];
  total: number;
  page: number;
  page_size: number;
}

export interface Application {
  id: number;
  job_id: number;
  worker_id: number;
  worker_name: string;
  worker_city?: string | null;
  worker_skills: string;
  worker_experience_years: number;
  job_title: string;
  job_category: string;
  job_city: string;
  job_wage_amount: number;
  job_wage_frequency: WageFrequency;
  employer_name: string;
  message?: string | null;
  availability_date?: string | null;
  status: ApplicationStatus;
  applied_at: string;
  updated_at: string;
}

export interface VoiceParseResponse {
  intent: "search_jobs" | "post_job";
  extracted: Record<string, any>;
  unrecognized_tokens: string[];
  confidence: number;
  missing_fields: string[];
  warnings: string[];
  provider_used?: string;
  ai_status?: string;
}

export interface AppConfigResponse {
  app_name: string;
  app_env: string;
  ai_provider: string;
  languages: Array<{ code: LanguageCode; label: string; english_label: string }>;
  categories: Array<{ id: string; label: string }>;
  cities: Array<{ name: string; latitude: number; longitude: number }>;
  demo_personas: Array<{
    id: number;
    name: string;
    role: RoleType;
    city: string | null;
    preferred_language: LanguageCode;
  }>;
}

export interface WorkerDashboardResponse {
  stats: {
    open_jobs_total: number;
    applications_count: number;
    accepted_count: number;
    saved_count: number;
  };
  recommended_jobs: Job[];
}

export interface EmployerDashboardResponse {
  stats: {
    active_jobs: number;
    total_jobs: number;
    total_applications: number;
    pending_applications: number;
    voice_interactions_recorded: number;
  };
  recent_jobs: Job[];
  recent_applications: Application[];
}
