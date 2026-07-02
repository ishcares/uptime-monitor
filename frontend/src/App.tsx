import './index.css';
import { useTargets } from './hooks/useTargets';
import AddForm from './components/AddForm';
import TargetCard from './components/TargetCard';

export default function App() {
  const { targets, loading, error, adding, addError, add, remove } = useTargets();

  const upCount   = targets.filter(t => t.latest_is_up === true).length;
  const downCount = targets.filter(t => t.latest_is_up === false).length;

  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="header">
        <div className="header-top">
          <div className="logo">📡</div>
          <h1>Uptime Monitor</h1>
        </div>
        <p className="subtitle">Monitoring {targets.length} URLs · refreshes every 15s</p>
      </header>

      {/* ── Stats bar ── */}
      <div className="stats-bar" role="region" aria-label="Status summary">
        <div className="stat-card">
          <div className="stat-label">Total</div>
          <div className="stat-value all">{targets.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Up</div>
          <div className="stat-value up">{upCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Down</div>
          <div className="stat-value down">{downCount}</div>
        </div>
      </div>

      {/* ── Add form ── */}
      <AddForm onAdd={add} adding={adding} error={addError} />

      {/* ── Loading / error / list ── */}
      {loading && <div className="loading-bar" role="progressbar" aria-label="Loading..." />}

      {error && (
        <div className="empty-state">
          <div className="empty-icon">⚠️</div>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && targets.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <p>No monitors yet. Add a URL above to start watching.</p>
        </div>
      )}

      <div className="targets-list" role="list" aria-label="Monitored URLs">
        {targets.map(target => (
          <TargetCard key={target.id} target={target} onDelete={remove} />
        ))}
      </div>

      {/* ── Footer ── */}
      <footer className="footer">
        <span className="poll-indicator">
          <span className="poll-dot" />
          Live · polling every 15s
        </span>
      </footer>
    </div>
  );
}
