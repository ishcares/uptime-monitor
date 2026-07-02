import { Target } from '../types';

interface TargetCardProps {
  target: Target;
  onDelete: (id: number) => void;
}

// Formats milliseconds into a human-readable string
function formatResponseTime(ms: number | null): string {
  if (ms === null) return '—';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

// Formats an ISO timestamp into a relative time string like "2m ago"
function formatRelativeTime(iso: string | null): string {
  if (!iso) return 'never';
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60)  return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

export default function TargetCard({ target, onDelete }: TargetCardProps) {
  // Determine status — three possible states:
  //   "up"      → we have a result and it's up
  //   "down"    → we have a result and it's down
  //   "unknown" → no ping result yet (freshly added target)
  const status =
    target.latest_is_up === null ? 'unknown' :
    target.latest_is_up         ? 'up'      : 'down';

  const statusLabel =
    status === 'unknown' ? 'Pending' :
    status === 'up'      ? `${target.latest_status_code ?? 'UP'}` : 
    target.latest_error_message || 'DOWN';

  return (
    <div className={`target-card ${status}`} id={`target-${target.id}`}>
      <div className={`status-dot ${status}`} />

      <div className="target-info">
        <div className="target-name">{target.name}</div>
        <div className="target-url">{target.url}</div>
      </div>

      <div className="target-meta">
        <span className={`badge ${status}`}>{statusLabel}</span>
        <span className="response-time">
          {formatResponseTime(target.latest_response_time_ms)}
        </span>
        <span className="checked-at">
          {formatRelativeTime(target.latest_checked_at)}
        </span>
        <button
          className="btn-delete"
          id={`delete-${target.id}`}
          onClick={() => onDelete(target.id)}
          title="Remove monitor"
        >
          Remove
        </button>
      </div>
    </div>
  );
}
