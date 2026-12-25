import { useState } from "react";

const NAV_ITEMS = [
  {
    id: "overview",
    adminLabel: "Overview",
    viewerLabel: "Overview",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </svg>
    ),
  },
  {
    id: "alerts",
    adminLabel: "Alerts",
    viewerLabel: "Alerts",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    ),
  },
  {
    id: "history",
    adminLabel: "Charts & History",
    viewerLabel: "Charts & History",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 3v18h18" />
        <path d="m19 9-5 5-4-4-3 3" />
      </svg>
    ),
  },
  {
    id: "operations",
    adminLabel: "Process Records & Config",
    viewerLabel: "Process Records",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
    ),
  },
  {
    id: "reports",
    adminLabel: "Reports & Backup",
    viewerLabel: "Reports & CSV",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6" />
        <path d="M16 13H8" />
        <path d="M16 17H8" />
      </svg>
    ),
  },
];

const MODE_OPTIONS = [
  { value: "real", label: "REAL · ESP32 Live", desc: "Physical ESP32 digester on local Wi-Fi" },
  { value: "simulated", label: "SIMULATED · Demo", desc: "Synthetic test scenarios only" },
  { value: "replay", label: "REPLAY · Dataset", desc: "Recorded historical JSONL dataset" },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  activeAlertCount,
  mode,
  onModeChange,
  isAdmin = false,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeModeObj = MODE_OPTIONS.find((m) => m.value === mode) || MODE_OPTIONS[0];

  function handleNavClick(id) {
    onSelectTab(id);
    setMobileOpen(false);
  }

  return (
    <aside className="sidebar">
      {/* Brand + Mobile Menu Toggle */}
      <div className="sidebar-top-row">
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 2c2.5 3.5 5 6.5 5 10a5 5 0 1 1-10 0c0-3.5 2.5-6.5 5-10Z" />
              <path d="M12 17a2 2 0 0 0 2-2c0-1.2-.9-2.4-2-3.7-1.1 1.3-2 2.5-2 3.7a2 2 0 0 0 2 2Z" />
            </svg>
          </div>
          <div>
            <div className="brand-title">Biogas Monitor</div>
            <div className="brand-sub">AASTU · Group 85</div>
          </div>
        </div>

        <button
          type="button"
          className="btn mobile-menu-btn"
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? "Close" : "Menu"}
        </button>
      </div>

      <div className={`sidebar-body ${mobileOpen ? "sidebar-body-open" : ""}`}>
        {/* Mode Switcher */}
        <div className={`mode-card mode-card-${mode}`}>
          <div className="mode-card-label">
            <span>Data Source</span>
            <span className="mode-dot" />
          </div>
          <select
            id="source-select"
            aria-label="Data Source Mode"
            value={mode}
            onChange={(e) => onModeChange(e.target.value)}
          >
            {MODE_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <div className="mode-card-desc">{activeModeObj.desc}</div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav" aria-label="Dashboard Sections">
          <div className="nav-section-label">Navigation</div>
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const label = isAdmin ? item.adminLabel : item.viewerLabel;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? "nav-item-active" : ""}`}
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{label}</span>
                {item.id === "alerts" && activeAlertCount > 0 && (
                  <span className="nav-badge-alert">{activeAlertCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Compact HSE Disclaimer */}
        <div className="sidebar-safety" role="note">
          <div className="safety-title">Monitoring Aid Only</div>
          <p>
            Does not certify gas safety, measure calibrated CH₄ % or H₂S ppm, or control digester
            valves. Follow AASTU HSE rules.
          </p>
        </div>
      </div>
    </aside>
  );
}
