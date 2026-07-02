// This file defines the TypeScript shape of data coming from the backend API.
// Keeping API types in one place means you update them once if the backend changes.

export interface Target {
  id: number;
  url: string;
  name: string;
  is_active: boolean;
  created_at: string;
  latest_status_code: number | null;
  latest_response_time_ms: number | null;
  latest_is_up: boolean | null;
  latest_checked_at: string | null;
  latest_error_message: string | null;
}
