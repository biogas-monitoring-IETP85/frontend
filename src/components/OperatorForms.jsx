import { useEffect, useState } from "react";
import { apiJson, getDeviceConfig, triggerDevicePoll, updateDeviceConfig } from "../api";
import { formatTime } from "../utils/format";

export default function OperatorForms({
  config,
  deviceStatus,
  manualReadings,
  feedEvents,
  onSaved,
  isAdmin = false,
}) {
  // Manual Reading form state
  const [manualType, setManualType] = useState("gas_bag_volume");
  const [manualValue, setManualValue] = useState("");
  const [manualOperator, setManualOperator] = useState("");
  const [manualNotes, setManualNotes] = useState("");
  const [manualFeedback, setManualFeedback] = useState({ text: "", isError: false });

  // Feed / Seeding form state
  const [feedType, setFeedType] = useState("feeding");
  const [feedMass, setFeedMass] = useState("");
  const [feedOperator, setFeedOperator] = useState("");
  const [feedDesc, setFeedDesc] = useState("");
  const [feedFeedback, setFeedFeedback] = useState({ text: "", isError: false });

  // Configuration form state
  const [cfgTmin, setCfgTmin] = useState("");
  const [cfgTmax, setCfgTmax] = useState("");
  const [cfgRateLimit, setCfgRateLimit] = useState("");
  const [cfgStage, setCfgStage] = useState("starter");
  const [cfgStageDays, setCfgStageDays] = useState("15");
  const [cfgFvs, setCfgFvs] = useState("");
  const [cfgYield, setCfgYield] = useState("");
  const [cfgRt, setCfgRt] = useState("");
  const [cfgCalGain, setCfgCalGain] = useState("1");
  const [cfgCalOffset, setCfgCalOffset] = useState("0");
  const [cfgCalApproved, setCfgCalApproved] = useState(false);
  const [cfgUpdatedBy, setCfgUpdatedBy] = useState("");
  const [cfgFeedback, setCfgFeedback] = useState({ text: "", isError: false });
  const [cfgDirty, setCfgDirty] = useState(false);

  // Physical ESP32 device polling config state (Admin only)
  const [espUrl, setEspUrl] = useState("");
  const [espDeviceId, setEspDeviceId] = useState("DIG-01");
  const [espIntervalS, setEspIntervalS] = useState("60");
  const [espTimeoutS, setEspTimeoutS] = useState("5");
  const [espPollEnabled, setEspPollEnabled] = useState(true);
  const [espDirty, setEspDirty] = useState(false);
  const [espSaving, setEspSaving] = useState(false);
  const [espPollingNow, setEspPollingNow] = useState(false);
  const [espFeedback, setEspFeedback] = useState({ text: "", isError: false });

  useEffect(() => {
    if (!isAdmin || espDirty) return;
    getDeviceConfig()
      .then((dc) => {
        setEspUrl(dc.esp32_url || "");
        setEspDeviceId(dc.device_id || "DIG-01");
        setEspIntervalS(String(dc.poll_interval_seconds ?? 60));
        setEspTimeoutS(String(dc.timeout_seconds ?? 5));
        setEspPollEnabled(Boolean(dc.polling_enabled));
      })
      .catch(() => {});
  }, [isAdmin, espDirty, deviceStatus]);

  useEffect(() => {
    if (!config || cfgDirty) return;
    setCfgTmin(config.temp_alarm_min_c ?? "");
    setCfgTmax(config.temp_alarm_max_c ?? "");
    setCfgRateLimit(config.temp_rate_limit_c_per_h ?? "");
    setCfgStage(config.stage_name || "starter");
    setCfgStageDays(config.stage_duration_days ?? 15);
    setCfgFvs(config.volatile_solids_fraction ?? "");
    setCfgYield(config.specific_gas_yield_l_per_kg_vs ?? "");
    setCfgRt(config.retention_time_days ?? "");
    setCfgCalGain(config.temp_cal_gain ?? 1);
    setCfgCalOffset(config.temp_cal_offset ?? 0);
    setCfgCalApproved(Boolean(config.temp_cal_approved));
  }, [config, cfgDirty]);

  async function submitManual(e) {
    e.preventDefault();
    try {
      await apiJson("/api/v1/manual-readings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reading_type: manualType,
          value: manualValue === "" ? null : Number(manualValue),
          operator: manualOperator.trim(),
          notes: manualNotes.trim() || null,
        }),
      });
      setManualFeedback({ text: "Saved MANUAL entry.", isError: false });
      setManualValue("");
      setManualNotes("");
      onSaved();
    } catch (err) {
      setManualFeedback({ text: `Error: ${err.message}`, isError: true });
    }
  }

  async function submitFeed(e) {
    e.preventDefault();
    try {
      await apiJson("/api/v1/feed-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_type: feedType,
          feed_mass_kg: feedMass === "" ? null : Number(feedMass),
          operator: feedOperator.trim(),
          description: feedDesc.trim() || null,
        }),
      });
      setFeedFeedback({ text: "Feed/stage event recorded.", isError: false });
      setFeedMass("");
      setFeedDesc("");
      onSaved();
    } catch (err) {
      setFeedFeedback({ text: `Error: ${err.message}`, isError: true });
    }
  }

  async function submitConfig(e) {
    e.preventDefault();
    const numOrNull = (v) => (v === "" || v === null ? null : Number(v));
    try {
      await apiJson("/api/v1/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updated_by: cfgUpdatedBy.trim(),
          updates: {
            temp_alarm_min_c: numOrNull(cfgTmin),
            temp_alarm_max_c: numOrNull(cfgTmax),
            temp_rate_limit_c_per_h: numOrNull(cfgRateLimit),
            stage_name: cfgStage,
            stage_duration_days: numOrNull(cfgStageDays),
            volatile_solids_fraction: numOrNull(cfgFvs),
            specific_gas_yield_l_per_kg_vs: numOrNull(cfgYield),
            retention_time_days: numOrNull(cfgRt),
            temp_cal_gain: numOrNull(cfgCalGain) ?? 1.0,
            temp_cal_offset: numOrNull(cfgCalOffset) ?? 0.0,
            temp_cal_approved: Boolean(cfgCalApproved),
          },
        }),
      });
      setCfgDirty(false);
      setCfgFeedback({ text: "Configuration updated.", isError: false });
      onSaved();
    } catch (err) {
      setCfgFeedback({ text: `Error: ${err.message}`, isError: true });
    }
  }

  async function submitDeviceConfig(e) {
    e.preventDefault();
    setEspSaving(true);
    setEspFeedback({ text: "", isError: false });
    try {
      await updateDeviceConfig({
        esp32_url: espUrl.trim(),
        device_id: espDeviceId.trim(),
        poll_interval_seconds: Number(espIntervalS),
        timeout_seconds: Number(espTimeoutS),
        polling_enabled: espPollEnabled,
      });
      setEspDirty(false);
      setEspFeedback({ text: "ESP32 device configuration saved.", isError: false });
      onSaved();
    } catch (err) {
      setEspFeedback({ text: `Error: ${err.message}`, isError: true });
    } finally {
      setEspSaving(false);
    }
  }

  async function handlePollNow() {
    setEspPollingNow(true);
    setEspFeedback({ text: "", isError: false });
    try {
      const res = await triggerDevicePoll();
      if (res.ok) {
        const tempTxt =
          res.reading?.reactor_temp !== null && res.reading?.reactor_temp !== undefined
            ? `${Number(res.reading.reactor_temp).toFixed(2)} °C`
            : "Sensor Fault (null)";
        setEspFeedback({
          text: `Poll succeeded: ${tempTxt}, MQ-4 ${Number(res.reading?.mq4_trend_percent ?? 0).toFixed(1)}%, MQ-135 ${Number(res.reading?.mq135_trend_percent ?? 0).toFixed(1)}%`,
          isError: false,
        });
      } else {
        setEspFeedback({
          text: `Poll failed: ${res.error || "ESP32 unreachable"}`,
          isError: true,
        });
      }
      onSaved();
    } catch (err) {
      setEspFeedback({ text: `Error: ${err.message}`, isError: true });
    } finally {
      setEspPollingNow(false);
    }
  }

  return (
    <>
      {!isAdmin && (
        <section className="welcome-banner section-block" role="note">
          <div>
            <strong>Viewer Read-Only Access</strong>
            <div className="muted" style={{ fontSize: "0.84rem", marginTop: "0.15rem" }}>
              You can view recorded manual entries and feeding events below. Administrator
              privileges are required to submit entries or modify configuration.
            </div>
          </div>
        </section>
      )}
      {/* Section A: Process Records (Admin & Viewer) */}
      <section className="section-block" aria-label="Process Records">
        <div className="ops-section-header">
          <h3>Process Records</h3>
          <span className="muted">
            {isAdmin
              ? "Manual readings, daily logs, and feeding events"
              : "Read-only manual checks and feeding history"}
          </span>
        </div>
        <div className="forms-grid">
      {/* Manual Gas-Bag & Daily Observations */}
      <article className="card">
        <div className="card-header">
          <div className="kpi-title-group">
            <span className="kpi-icon icon-sky" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </span>
            <h2>{isAdmin ? "Record Manual Reading / Daily Log" : "Manual Readings & Daily Logs"}</h2>
          </div>
          <span className="badge badge-manual">MANUAL</span>
        </div>
        {isAdmin && (
        <form className="stack-form" onSubmit={submitManual}>
          <label>
            Entry Type
            <select value={manualType} onChange={(e) => setManualType(e.target.value)} required>
              <option value="gas_bag_volume">Gas-Bag Volume (L)</option>
              <option value="manual_temp">Reference Thermometer (°C)</option>
              <option value="manual_ph">Manual pH Check (target 6.5–7.5)</option>
              <option value="daily_log">Daily Operator Observation</option>
            </select>
          </label>
          <label>
            Value (optional for daily observation)
            <input
              type="number"
              step="0.01"
              value={manualValue}
              onChange={(e) => setManualValue(e.target.value)}
              placeholder="e.g. 12.5"
            />
          </label>
          <label>
            Operator Name
            <input
              type="text"
              required
              value={manualOperator}
              onChange={(e) => setManualOperator(e.target.value)}
              placeholder="e.g. Tsion / Yordanos"
            />
          </label>
          <label>
            Notes
            <textarea
              rows={2}
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              placeholder="Scrubber condition, leak check, slurry notes..."
            />
          </label>
          <button type="submit" className="btn btn-primary">
            Save Manual Entry
          </button>
          <div className={`form-feedback ${manualFeedback.isError ? "form-feedback-error" : ""}`}>
            {manualFeedback.text}
          </div>
        </form>
        )}
        <div className="mini-table-wrap">
          {manualReadings.length > 0 ? (
            <table className="mini-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Value</th>
                  <th>Op</th>
                </tr>
              </thead>
              <tbody>
                {manualReadings.slice(0, 6).map((r) => (
                  <tr key={r.id}>
                    <td title={r.recorded_at}>{formatTime(r.recorded_at)}</td>
                    <td>{r.reading_type.replaceAll("_", " ")}</td>
                    <td>
                      {r.value ?? ""} {r.unit || ""}
                    </td>
                    <td>{r.operator}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">No manual entries yet.</div>
          )}
        </div>
      </article>

      {/* Feed & Seeding Events */}
      <article className="card">
        <div className="card-header">
          <div className="kpi-title-group">
            <span className="kpi-icon icon-emerald" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22v-7" />
                <path d="M7 10c0-3.5 2.5-6 5-8 2.5 2 5 4.5 5 8a5 5 0 0 1-10 0Z" />
              </svg>
            </span>
            <h2>{isAdmin ? "Record Seeding / Feed Event" : "Seeding & Feed Events"}</h2>
          </div>
          <span className="unit-tag">Process Events</span>
        </div>
        {isAdmin && (
        <form className="stack-form" onSubmit={submitFeed}>
          <label>
            Event Type
            <select value={feedType} onChange={(e) => setFeedType(e.target.value)} required>
              <option value="feeding">Feeding Event</option>
              <option value="seeding">Digester Seeding (Sets Stage Start)</option>
              <option value="stage_change">Stage Transition</option>
              <option value="maintenance">Scrubber / Maintenance</option>
            </select>
          </label>
          <label>
            Feed Mass (kg, optional)
            <input
              type="number"
              step="0.01"
              min="0"
              value={feedMass}
              onChange={(e) => setFeedMass(e.target.value)}
              placeholder="e.g. 3.5"
            />
          </label>
          <label>
            Operator Name
            <input
              type="text"
              required
              value={feedOperator}
              onChange={(e) => setFeedOperator(e.target.value)}
              placeholder="e.g. Yordanos"
            />
          </label>
          <label>
            Description
            <input
              type="text"
              value={feedDesc}
              onChange={(e) => setFeedDesc(e.target.value)}
              placeholder="1:1 fresh cow dung & water dilution"
            />
          </label>
          <button type="submit" className="btn btn-primary">
            Record Event
          </button>
          <div className={`form-feedback ${feedFeedback.isError ? "form-feedback-error" : ""}`}>
            {feedFeedback.text}
          </div>
        </form>
        )}
        <div className="mini-table-wrap">
          {feedEvents.length > 0 ? (
            <table className="mini-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Mass</th>
                  <th>Op</th>
                </tr>
              </thead>
              <tbody>
                {feedEvents.slice(0, 6).map((r) => (
                  <tr key={r.id}>
                    <td title={r.event_time}>{formatTime(r.event_time)}</td>
                    <td>{r.event_type.replaceAll("_", " ")}</td>
                    <td>{r.feed_mass_kg ?? "-"} kg</td>
                    <td>{r.operator}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">No feed events yet.</div>
          )}
        </div>
      </article>
        </div>
      </section>

      {/* Section B: Physical ESP32 Device Configuration (Admin only) */}
      {isAdmin && (
      <section className="section-block" aria-label="ESP32 Device Configuration">
        <div className="ops-section-header">
          <h3>ESP32 Device</h3>
          <span className="muted">
            Local Wi-Fi endpoint and 60s polling controls
          </span>
        </div>
        <article className="card">
          <div className="card-header wrap-header">
            <div className="kpi-title-group">
              <span className="kpi-icon icon-emerald" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="4" y="4" width="16" height="16" rx="2" />
                  <path d="M9 9h6v6H9z" />
                </svg>
              </span>
              <h2>ESP32 HTTP Poller ({deviceStatus?.device_id || espDeviceId})</h2>
            </div>
            <div className="btn-row">
              <span className="unit-tag">
                Status: {deviceStatus?.status || "WAITING_FOR_FIRST_READING"}
              </span>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handlePollNow}
                disabled={espPollingNow}
              >
                {espPollingNow ? "Polling ESP32..." : "Poll ESP32 Now"}
              </button>
            </div>
          </div>

          <div className="kpi-sub" style={{ marginBottom: "0.75rem" }}>
            Endpoint: <code>{deviceStatus?.data_endpoint || `${espUrl}/data`}</code> · Last OK:{" "}
            <strong>
              {deviceStatus?.last_successful_poll
                ? formatTime(deviceStatus.last_successful_poll)
                : "Never"}
            </strong>
            {deviceStatus?.last_error ? (
              <span className="form-feedback-error"> · Last error: {deviceStatus.last_error}</span>
            ) : null}
          </div>

          <form className="stack-form" onSubmit={submitDeviceConfig}>
            <div className="two-col">
              <label>
                ESP32 IP / Base URL
                <input
                  type="url"
                  required
                  value={espUrl}
                  onChange={(e) => {
                    setEspDirty(true);
                    setEspUrl(e.target.value);
                  }}
                  placeholder="http://192.168.1.105"
                />
              </label>
              <label>
                Device ID
                <input
                  type="text"
                  required
                  value={espDeviceId}
                  onChange={(e) => {
                    setEspDirty(true);
                    setEspDeviceId(e.target.value);
                  }}
                  placeholder="DIG-01"
                />
              </label>
            </div>
            <div className="two-col">
              <label>
                Polling Interval (seconds)
                <input
                  type="number"
                  min="5"
                  max="86400"
                  required
                  value={espIntervalS}
                  onChange={(e) => {
                    setEspDirty(true);
                    setEspIntervalS(e.target.value);
                  }}
                />
              </label>
              <label>
                HTTP Timeout (seconds)
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="60"
                  required
                  value={espTimeoutS}
                  onChange={(e) => {
                    setEspDirty(true);
                    setEspTimeoutS(e.target.value);
                  }}
                />
              </label>
            </div>
            <label className="inline-toggle">
              <input
                type="checkbox"
                checked={espPollEnabled}
                onChange={(e) => {
                  setEspDirty(true);
                  setEspPollEnabled(e.target.checked);
                }}
              />
              Enable automatic background ESP32 polling
            </label>
            <div className="btn-row">
              <button type="submit" className="btn btn-primary" disabled={espSaving}>
                {espSaving ? "Saving..." : "Save Device Config"}
              </button>
            </div>
            <div className={`form-feedback ${espFeedback.isError ? "form-feedback-error" : ""}`}>
              {espFeedback.text}
            </div>
          </form>

          <details className="raw-details">
            <summary>Hardware Wiring &amp; Sensor Notes</summary>
            <div className="kpi-meta-line" style={{ marginTop: "0.45rem" }}>
              GPIO 4: DS18B20 (3V3 pull-up) · GPIO 34: MQ-4 (10k/10k divider, 48h heater preheat) ·
              GPIO 35: MQ-135 (10k/10k divider, downstream of 100g steel-wool scrubber) ·
              GPIO 25/26: Green/Red LEDs (220 Ω)
            </div>
          </details>
        </article>
      </section>
      )}

      {/* Section C: System Configuration (Admin only) */}
      {isAdmin && (
      <section className="section-block" aria-label="System Configuration">
        <div className="ops-section-header">
          <h3>Alarm &amp; Process Settings</h3>
          <span className="muted">
            Temperature limits and digester parameters
          </span>
        </div>
        <article className="card">
        <div className="card-header">
          <div className="kpi-title-group">
            <span className="kpi-icon icon-indigo" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 0 1 0 4h-.09c-.72 0-1.25.4-1.51 1Z" />
              </svg>
            </span>
            <h2>Process &amp; Alarm Parameters</h2>
          </div>
          <span className="unit-tag">Traceable Config</span>
        </div>
        <form className="stack-form" onSubmit={submitConfig}>
          <div className="two-col">
            <label>
              Temp Min Alarm (°C)
              <input
                type="number"
                step="0.1"
                value={cfgTmin}
                onChange={(e) => {
                  setCfgDirty(true);
                  setCfgTmin(e.target.value);
                }}
                placeholder="Unset"
              />
            </label>
            <label>
              Temp Max Alarm (°C)
              <input
                type="number"
                step="0.1"
                value={cfgTmax}
                onChange={(e) => {
                  setCfgDirty(true);
                  setCfgTmax(e.target.value);
                }}
                placeholder="Unset"
              />
            </label>
          </div>
          <div className="two-col">
            <label>
              Stage Name
              <select
                value={cfgStage}
                onChange={(e) => {
                  setCfgDirty(true);
                  setCfgStage(e.target.value);
                }}
              >
                <option value="starter">Starter (15 d)</option>
                <option value="main">Main Batch (25-27 d)</option>
              </select>
            </label>
            <label>
              Stage Duration (days)
              <input
                type="number"
                step="1"
                min="1"
                value={cfgStageDays}
                onChange={(e) => {
                  setCfgDirty(true);
                  setCfgStageDays(e.target.value);
                }}
              />
            </label>
          </div>
          <div className="two-col">
            <label>
              Volatile Solids f_VS
              <input
                type="number"
                step="0.001"
                min="0"
                max="1"
                value={cfgFvs}
                onChange={(e) => {
                  setCfgDirty(true);
                  setCfgFvs(e.target.value);
                }}
                placeholder="e.g. 0.131"
              />
            </label>
            <label>
              Specific Yield Y (L/kg VS)
              <input
                type="number"
                step="1"
                min="0"
                value={cfgYield}
                onChange={(e) => {
                  setCfgDirty(true);
                  setCfgYield(e.target.value);
                }}
                placeholder="e.g. 305"
              />
            </label>
          </div>
          <div className="two-col">
            <label>
              Retention Time RT (days)
              <input
                type="number"
                step="0.5"
                min="1"
                value={cfgRt}
                onChange={(e) => {
                  setCfgDirty(true);
                  setCfgRt(e.target.value);
                }}
                placeholder="e.g. 26"
              />
            </label>
            <label>
              Temp Rate Limit (°C/h)
              <input
                type="number"
                step="0.1"
                min="0"
                value={cfgRateLimit}
                onChange={(e) => {
                  setCfgDirty(true);
                  setCfgRateLimit(e.target.value);
                }}
                placeholder="Optional, e.g. 2.0"
              />
            </label>
          </div>
          <div className="two-col">
            <label>
              DS18B20 Gain (Water-Bath Cal)
              <input
                type="number"
                step="0.001"
                value={cfgCalGain}
                onChange={(e) => {
                  setCfgDirty(true);
                  setCfgCalGain(e.target.value);
                }}
                placeholder="1.0"
              />
            </label>
            <label>
              DS18B20 Offset (°C)
              <input
                type="number"
                step="0.01"
                value={cfgCalOffset}
                onChange={(e) => {
                  setCfgDirty(true);
                  setCfgCalOffset(e.target.value);
                }}
                placeholder="0.0"
              />
            </label>
          </div>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={cfgCalApproved}
              onChange={(e) => {
                setCfgDirty(true);
                setCfgCalApproved(e.target.checked);
              }}
            />
            Apply approved DS18B20 water-bath calibration (gain × raw + offset)
          </label>
          <div className="two-col">
            <label>
              Updated By
              <input
                type="text"
                required
                value={cfgUpdatedBy}
                onChange={(e) => setCfgUpdatedBy(e.target.value)}
                placeholder="Chemical / SW Lead"
              />
            </label>
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setCfgDirty(true);
                  setCfgTmin("30");
                  setCfgTmax("35");
                  setCfgStage("main");
                  setCfgStageDays("26");
                  setCfgFvs("0.131");
                  setCfgYield("305");
                  setCfgRt("26");
                  setCfgFeedback({
                    text: "Proposal defaults loaded into form (30-35 °C, f_VS 0.131, Y 305, RT 26 d). Click Update Configuration to save.",
                    isError: false,
                  });
                }}
              >
                Load Proposal Defaults
              </button>
            </div>
          </div>
          <button type="submit" className="btn btn-primary">
            Update Configuration
          </button>
          <div className={`form-feedback ${cfgFeedback.isError ? "form-feedback-error" : ""}`}>
            {cfgFeedback.text}
          </div>
        </form>
      </article>
      </section>
      )}
    </>
  );
}
