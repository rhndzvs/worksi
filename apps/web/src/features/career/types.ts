export interface CareerPage<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface CareerTask {
  id: string;
  application_id: string | null;
  title: string;
  description: string | null;
  type: string;
  priority: "low" | "medium" | "high";
  due_at: string | null;
  timezone: string | null;
  status: "pending" | "in_progress" | "completed" | "cancelled";
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  overdue: boolean;
  due_today: boolean;
}

export interface CareerContact {
  id: string;
  full_name: string;
  role: string | null;
  company_id: string | null;
  company_name: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  profile_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CareerInterview {
  id: string;
  application_id: string;
  title: string;
  type: string;
  scheduled_at: string;
  timezone: string;
  duration_minutes: number;
  format: string;
  meeting_url: string | null;
  location: string | null;
  interviewer_name: string | null;
  interviewer_contact: string | null;
  status: string;
  outcome: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CareerAssessment {
  id: string;
  application_id: string;
  title: string;
  type: string;
  description: string | null;
  instructions_url: string | null;
  due_at: string | null;
  timezone: string | null;
  submission_url: string | null;
  status: string;
  result: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CareerActivity {
  id: string;
  application_id: string;
  type: string;
  title: string;
  description: string | null;
  related_entity_type: string | null;
  related_entity_id: string | null;
  event_at: string;
  created_at: string;
}

export const CAREER_QUERY_KEY = ["career"] as const;
