// Shared TypeScript interfaces used across the backend.
// Having them in one place means if you change the shape of data,
// you only change it here — TypeScript will flag mismatches everywhere else.

export interface Target {
  id: number;
  url: string;
  name: string;
  is_active: boolean;
  created_at: Date;
}

export interface PingLog {
  id: number;
  target_id: number;
  status_code: number | null;  // null when the server was unreachable (no HTTP response)
  response_time_ms: number;
  is_up: boolean;
  error_message: string | null;
  checked_at: Date;
}

// What pingUrl() returns — matches PingLog minus the DB-assigned fields
export interface PingResult {
  status_code: number | null;
  response_time_ms: number;
  is_up: boolean;
  error_message: string | null;
}

// What the frontend sees: a target combined with its latest ping result
export interface TargetWithStatus extends Target {
  latest_status_code: number | null;
  latest_response_time_ms: number | null;
  latest_is_up: boolean | null;
  latest_checked_at: Date | null;
}
