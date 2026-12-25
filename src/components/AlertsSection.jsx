import { useEffect, useState } from "react";
import { apiJson } from "../api";
import { formatTime } from "../utils/format";

const ALERT_RULES = [
  {
    name: "sensor_disconnected",
    trigger: "DS18B20 temperature_valid=false or null temperature in 3 consecutive readings",
  },
  {
    name: "temp_out_of_range",
    trigger: "3 consecutive temperature readings outside configured limits (default 30–35 °C)",
  },
  {
    name: "controller_offline",
    trigger: "ESP32 unreachable on GET /data or no reading received within offline threshold",
  },
  {
    name: "invalid_data",
    trigger: "3 or more malformed or invalid payloads within 1 hour",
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
      <section className="card section-block card-accent-rose">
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
        <div className="alerts-list">
          {alerts.length === 0 ? (
            <div className="empty-state">
              No alerts recorded for {mode.toUpperCase()} mode.
            </div>
          ) : (
            alerts.map((a) => (
              <div
                key={a.id}
                className={`alert-item ${a.status === "cleared" ? "alert-cleared" : ""}`}
              >
                <div>
                  <strong>
                    [{a.status.toUpperCase()}] {a.alert_type}
                  </strong>{" "}
                  ({a.device_id})
                  <div>{a.details || ""}</div>
                </div>
                <div className="muted" title={a.start_time}>
                  Started: {formatTime(a.start_time)}
                  {a.clear_time ? (
                    <>
                      <br />
                      Cleared: {formatTime(a.clear_time)}
                    </>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {detailed && (
        <section className="forms-grid section-block">
          {isAdmin && (
            <article className="card card-accent-amber">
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
                        <td title={r.received_at}>{formatTime(r.received_at)}</td>
                        <td>{r.device_id || "—"}</td>
                        <td>
                          <code>{r.reason_code}</code>
                        </td>
                        <td>{r.detail || ""}</td>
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

          <article className="card card-accent-indigo">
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
                    <th>Alert Type</th>
                    <th>Trigger Condition</th>
                  </tr>
                </thead>
                <tbody>
                  {ALERT_RULES.map((rule) => (
                    <tr key={rule.name}>
                      <td>
                        <code>{rule.name}</code>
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
