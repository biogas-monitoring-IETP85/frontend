import { formatTime } from "../utils/format";

const ADMIN_TAB_TITLES = {
  overview: {
    title: "Overview",
    subtitle: "Live temperature, gas trends, and ESP32 status",
  },
  alerts: {
    title: "Alerts",
    subtitle: "Active faults and rejected payloads",
  },
  history: {
    title: "History",
    subtitle: "Sensor trends and missing intervals",
  },
  operations: {
    title: "Operations",
    subtitle: "ESP32 config, manual checks, and process settings",
  },
  reports: {
    title: "Reports & Backups",
    subtitle: "Summaries, CSV export, and SQLite recovery",
  },
};

const VIEWER_TAB_TITLES = {
  overview: {
    title: "Overview",
    subtitle: "Live temperature, gas trends, and ESP32 status",
  },
  alerts: {
    title: "Alerts",
    subtitle: "Active faults and alert rules",
  },
  history: {
    title: "History",
    subtitle: "Sensor trends and missing intervals",
  },
  operations: {
    title: "Records",
    subtitle: "Read-only manual checks and feeding logs",
  },
  reports: {
    title: "Reports",
    subtitle: "Summaries and CSV export",
  },
};

const MODE_LABELS = {
  real: "Real",
  simulated: "Simulated",
  replay: "Replay",
};

function resolveEsp32Status(deviceStatus) {
  if (!deviceStatus) {
    return { label: "Waiting for first reading", tone: "warn" };
  }
  const conn = deviceStatus.connection_status || deviceStatus.status;
  if (conn === "ONLINE" || deviceStatus.connected) {
    return { label: "ESP32 Online", tone: "ok" };
  }
  if (conn === "OFFLINE") {
    return { label: "ESP32 Offline", tone: "err" };
  }
  if (deviceStatus.status === "CONNECTING" || conn === "CONNECTING") {
    return { label: "Connecting", tone: "warn" };
  }
  return { label: "Waiting for first reading", tone: "warn" };
}

export default function Topbar({
  activeTab,
  mode,
  currentData,
  deviceStatus,
  countdown,
  onRefresh,
  user,
  onLogout,
  isAdmin = false,
}) {
  const titles = isAdmin ? ADMIN_TAB_TITLES : VIEWER_TAB_TITLES;
  const info = titles[activeTab] || titles.overview;
  const isRealMode = mode === "real";
  const ledState = !isRealMode ? currentData?.led_state : null;
  const ledTone =
    ledState === "NORMAL" ? "ok" : ledState === "ERROR" ? "err" : "warn";
  const espStatus = resolveEsp32Status(deviceStatus);
  const hasTempFault = Boolean(
    deviceStatus?.sensor_fault ||
      (isRealMode && currentData?.latest_reading?.temperature_valid === false)
  );
  const pollDetailTitle = [
    deviceStatus?.esp32_url ? `ESP32: ${deviceStatus.esp32_url}` : "",
    deviceStatus?.poll_interval_seconds
      ? `Poll interval: ${deviceStatus.poll_interval_seconds}s`
      : "",
    deviceStatus?.last_successful_poll
      ? `Last OK: ${formatTime(deviceStatus.last_successful_poll)}`
      : "No successful poll yet",
    deviceStatus?.last_error ? `Error: ${deviceStatus.last_error}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="topbar-title-row">
          <h1>{info.title}</h1>
          <span className={`topbar-mode-tag topbar-mode-${mode}`}>
            {MODE_LABELS[mode] || "Real"}
          </span>
        </div>
        <p className="topbar-sub">{info.subtitle}</p>
      </div>

      <div className="topbar-actions">
        <span
          className={`status-inline status-${espStatus.tone}`}
          title={pollDetailTitle || "Physical ESP32 connection status"}
        >
          <span className="status-dot" />
          {espStatus.label}
        </span>
        {hasTempFault && (
          <span
            className="status-inline status-err"
            title="DS18B20 temperature sensor returned invalid data"
          >
            <span className="status-dot" />
            Temperature Sensor Fault
          </span>
        )}
        {ledState && (
          <span className={`status-inline status-${ledTone}`} title="Simulated / Replay status">
            <span className="status-dot" />
            {ledState}
          </span>
        )}

        <span className="topbar-sep" aria-hidden="true" />

        <button
          type="button"
          className="btn btn-ghost topbar-sync-btn"
          onClick={onRefresh}
          title="Refresh data now"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <path d="M21 3v6h-6" />
          </svg>
          <span>{countdown}s</span>
        </button>

        {user && (
          <>
            <span className="topbar-sep" aria-hidden="true" />
            <div className="topbar-user" title={user.email}>
              <span className="user-name">{user.full_name}</span>
              <span className="user-role-text">{user.role}</span>
            </div>
            <button type="button" className="btn btn-ghost" onClick={onLogout}>
              Logout
            </button>
          </>
        )}
      </div>
    </header>
  );
}
