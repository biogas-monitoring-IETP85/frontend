const ADMIN_TAB_TITLES = {
  overview: {
    title: "Digester Overview",
    subtitle: "Real-time slurry temperature, relative gas trends, and system health",
  },
  alerts: {
    title: "Alerts & Diagnostics",
    subtitle: "Mode-scoped alarm lifecycle, rejected payload logs, and rule thresholds",
  },
  history: {
    title: "Charts & History",
    subtitle: "Gap-preserving time series across selected UTC date ranges",
  },
  operations: {
    title: "Process Records & System Configuration",
    subtitle: "Manual observations, feeding events, and digester alarm/stage configuration",
  },
  reports: {
    title: "Reports & Backups",
    subtitle: "Daily/weekly summaries, test-run comparisons, CSV export, and SQLite recovery",
  },
};

const VIEWER_TAB_TITLES = {
  overview: {
    title: "Digester Overview",
    subtitle: "Real-time slurry temperature, relative gas trends, and system health",
  },
  alerts: {
    title: "Alerts",
    subtitle: "Mode-scoped alarm lifecycle and alert rule thresholds",
  },
  history: {
    title: "Charts & History",
    subtitle: "Gap-preserving time series across selected UTC date ranges",
  },
  operations: {
    title: "Process Records",
    subtitle: "Read-only manual gas-bag readings, daily observations, and feeding/seeding events",
  },
  reports: {
    title: "Reports & CSV",
    subtitle: "Daily/weekly summaries, test-run comparisons, and CSV export",
  },
};

const MODE_LABELS = {
  real: "REAL MODE",
  simulated: "SIMULATED MODE",
  replay: "REPLAY MODE",
};

export default function Topbar({
  activeTab,
  mode,
  currentData,
  countdown,
  onRefresh,
  user,
  onLogout,
  isAdmin = false,
}) {
  const titles = isAdmin ? ADMIN_TAB_TITLES : VIEWER_TAB_TITLES;
  const info = titles[activeTab] || titles.overview;
  const ledState = currentData?.led_state || "WARNING";
  const ledClass = `led-badge led-${String(ledState).toLowerCase()}`;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="topbar-title-row">
          <h1>{info.title}</h1>
          <span className={`mode-pill-top mode-pill-${mode}`}>
            {MODE_LABELS[mode] || "REAL MODE"}
          </span>
        </div>
        <p className="topbar-sub">{info.subtitle}</p>
      </div>

      <div className="topbar-actions">
        <span className={ledClass} title="Controller Status Priority">
          {ledState}
        </span>
        {user && (
          <div className="user-chip" title={user.email}>
            <span className="user-name">{user.full_name}</span>
            <span className={`role-pill role-pill-${user.role}`}>
              {String(user.role).toUpperCase()}
            </span>
          </div>
        )}
        <div className="refresh-group">
          <span className="refresh-timer" title="Auto-refresh countdown">
            <span className="pulse-dot" />
            {countdown}s
          </span>
          <button type="button" className="btn btn-refresh" onClick={onRefresh}>
            Refresh
          </button>
        </div>
        {user && (
          <button type="button" className="btn" onClick={onLogout}>
            Logout
          </button>
        )}
      </div>
    </header>
  );
}
