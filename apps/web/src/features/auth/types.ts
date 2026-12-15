export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface SessionSnapshot {
  user: User | null;
  csrfToken: string | null;
}
