export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  role: "owner" | "admin" | "developer" | "viewer" | string;
}

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  full_name: string;
  avatar_url?: string | null;
  job_title?: string | null;
  bio?: string | null;
  is_email_verified: boolean;
  github_connected: boolean;
  github_username?: string | null;
}

export interface AuthTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: AuthUser;
  workspaces: WorkspaceSummary[];
  dev_verification_token?: string | null;
}

export interface DashboardOverview {
  workspace_id: string;
  workspace_name: string;
  role: string;
  stats: {
    total_projects: number;
    connected_repositories: number;
    open_bugs: number;
    completed_tasks: number;
    pending_code_reviews: number;
    test_success_rate: number | null;
  };
  recent_projects: Array<{
    id: string;
    name: string;
    key: string;
    status: string;
    priority: string;
    deadline: string | null;
  }>;
  pending_tasks: Array<{
    id: string;
    title: string;
    status: string;
    priority: string;
    due_date: string | null;
  }>;
  recent_activity: Array<{
    id: string;
    action: string;
    entity_type: string;
    summary: string;
    actor_name: string | null;
    created_at: string;
  }>;
  test_trend: Array<{
    label: string;
    passed: number;
    failed: number;
  }>;
  unread_notifications: number;
  integrations_status: {
    github_oauth: boolean;
    ai_provider: boolean;
    smtp_email: boolean;
  };
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: string;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}
