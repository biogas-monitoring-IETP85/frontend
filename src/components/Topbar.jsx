const TAB_TITLES = {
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
    title: "Operator Logs & Configuration",
    subtitle: "Manual gas-bag measurements, seeding/feeding events, and process limits",
  },
  reports: {
    title: "Reports & Backups",
    subtitle: "Daily/weekly summaries, test-run comparisons, CSV export, and SQLite recovery",
  },
};

const MODE_LABELS = {
  real: "REAL MODE",
  simulated: "SIMULATED MODE",
  replay: "REPLAY MODE",
};

export default function Topbar({ activeTab, mode, currentData, countdown, onRefresh }) {
  const info = TAB_TITLES[activeTab] || TAB_TITLES.overview;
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
        <div className="refresh-group">
          <span className="refresh-timer" title="Auto-refresh countdown">
            <span className="pulse-dot" />
            {countdown}s
          </span>
          <button type="button" className="btn btn-refresh" onClick={onRefresh}>
            Refresh
          </button>
        </div>
      </div>
    </header>
  );
}
