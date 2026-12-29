import { useEffect, useState } from "react";
import { apiJson } from "../api";
import { describeAlert, formatTime } from "../utils/format";

const ALERT_RULES = [
  {
    type: "controller_offline",
    trigger: "ESP32 unreachable over Wi-Fi or no reading received within threshold",
  },
  {
    type: "sensor_disconnected",
    trigger: "DS18B20 returned invalid or null temperature 3 times in a row",
  },
  {
    type: "temp_out_of_range",
    trigger: "Temperature stayed outside configured ESP32 / alarm limits for 3 readings",
  },
  {
    type: "invalid_data",
    trigger: "3 or more malformed or out-of-range payloads in 1 hour",
  },
  {
    type: "delayed_onset",
    trigger: "Reactor temperature stayed below 25 °C for 3 readings",
  },
  {
    type: "temp_rate_of_change",
    trigger: "1-hour temperature swing exceeded configured °C/h limit",
  },
  {
    type: "gas_sensor_saturated",
    trigger: "MQ-4 or MQ-135 module output stayed above 5.0 V full scale",
  },
  {
    type: "failed_startup",
    trigger: "Day 20+ since seeding with no gas-bag volume or MQ-4 trend rise",
  },
];

export default function AlertsSection({
  mode,
  alerts,
  includeCleared,
  onToggleCleared,
  detailed = false,
  isAdmin = false,
}) {
  const [rejected, setRejected] = useState([]);

  useEffect(() => {
    if (!detailed || !isAdmin) {
      setRejected([]);
      return;
    }
    apiJson("/api/v1/rejected?limit=15")
      .then((res) => setRejected(res.rejected_messages || []))
      .catch(() => {});
  }, [detailed, isAdmin, alerts]);

  return (
    <>
      <section className="card section-block">
        <div className="card-header">
          <div className="kpi-title-group">
            <span className="kpi-icon icon-rose" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </span>
            <h2>Alerts ({mode.toUpperCase()})</h2>
          </div>
          <label className="inline-toggle">
            <input
              type="checkbox"
              checked={includeCleared}
              onChange={(e) => onToggleCleared(e.target.checked)}
            />
            Show cleared history
          </label>
        </div>
        <div className="alerts-feed">
          {alerts.length === 0 ? (
            <div className="empty-state">
              No alerts for {mode.toUpperCase()} mode.
            </div>
          ) : (
            alerts.map((a) => {
              const meta = describeAlert(a.alert_type);
              const isCleared = a.status === "cleared";
              return (
                <div
                  key={a.id}
                  className={`alert-row ${isCleared ? "alert-row-cleared" : ""}`}
                >
                  <div className="alert-row-main">
                    <div className="alert-row-title">
                      <span className={`status-inline ${isCleared ? "status-ok" : "status-err"}`}>
                        <span className="status-dot" />
                        {isCleared ? "Resolved" : "Active"}
                      </span>
                      <strong>{meta.title}</strong>
                      <span className="unit-tag">{a.device_id}</span>
                    </div>
                    {meta.summary && <div className="alert-row-summary">{meta.summary}</div>}
                    {a.details && (
                      <div className="alert-row-detail">
                        Details: {a.details}
                      </div>
                    )}
                    {!isCleared && meta.hint && (
                      <div className="alert-row-hint">Next step: {meta.hint}</div>
                    )}
                  </div>
                  <div className="alert-row-time" title={a.start_time}>
                    <div>Started: {formatTime(a.start_time)}</div>
                    {a.clear_time ? <div>Resolved: {formatTime(a.clear_time)}</div> : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {detailed && (
        <section className="alerts-detail-grid section-block">
          {isAdmin && (
            <article className="card">
            <div className="card-header">
              <div className="kpi-title-group">
                <span className="kpi-icon icon-amber" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v4" />
                    <path d="M12 16h.01" />
                  </svg>
                </span>
                <h2>Rejected Message Diagnostics</h2>
              </div>
              <span className="unit-tag">Last 15</span>
            </div>
            {rejected.length > 0 ? (
              <div className="mini-table-wrap table-tall">
                <table className="mini-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Device</th>
                      <th>Code</th>
                      <th>Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rejected.map((r) => (
                      <tr key={r.id}>
                        <td className="cell-nowrap" title={r.received_at}>
                          {formatTime(r.received_at)}
                        </td>
                        <td className="cell-nowrap">{r.device_id || "-"}</td>
                        <td className="cell-nowrap">
                          <code className="code-pill">{r.reason_code}</code>
                        </td>
                        <td className="cell-detail">{r.detail || ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">No rejected payloads recorded.</div>
            )}
          </article>
          )}

          <article className="card">
            <div className="card-header">
              <div className="kpi-title-group">
                <span className="kpi-icon icon-indigo" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                  </svg>
                </span>
                <h2>Alert Rules Reference</h2>
              </div>
              <span className="unit-tag">Auto-Clear Enabled</span>
            </div>
            <div className="mini-table-wrap table-tall">
              <table className="mini-table">
                <thead>
                  <tr>
                    <th>Alert</th>
                    <th>Trigger Condition</th>
                  </tr>
                </thead>
                <tbody>
                  {ALERT_RULES.map((rule) => (
                    <tr key={rule.type}>
                      <td className="cell-nowrap">
                        <strong>{describeAlert(rule.type).title}</strong>
                      </td>
                      <td>{rule.trigger}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </section>
      )}
    </>
  );
}
