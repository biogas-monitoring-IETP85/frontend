import { useEffect, useState } from "react";
import { API_CONFIG_ERROR, apiDownloadCsv, apiJson } from "../api";
import { formatTime } from "../utils/format";

export default function ReportsSection({ mode, filterStart, filterEnd, isAdmin = false }) {
  const [report, setReport] = useState(null);
  const [backups, setBackups] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const csvParams = new URLSearchParams({ data_source: mode });
  if (filterStart) csvParams.set("start", filterStart);
  if (filterEnd) csvParams.set("end", filterEnd);
  const csvPath = `/api/v1/export/csv?${csvParams.toString()}`;

  async function refreshBackups() {
    if (!isAdmin) return;
    try {
      const res = await apiJson("/api/v1/backups");
      setBackups(res.backups || []);
    } catch {
      // Ignore silent list errors if backend is offline
    }
  }

  useEffect(() => {
    refreshBackups();
  }, [isAdmin]);

  async function handleCsvExport() {
    if (API_CONFIG_ERROR) {
      setError(API_CONFIG_ERROR);
      return;
    }
    setError("");
    try {
      await apiDownloadCsv(csvPath, `biogas_${mode}_export.csv`);
    } catch (err) {
      setError(`CSV export error: ${err.message}`);
    }
  }

  async function loadReport(kind, url) {
    setLoading(true);
    setError("");
    try {
      const data = await apiJson(url);
      setReport({ kind, data });
    } catch (err) {
      setError(err.message);
      setReport(null);
    } finally {
      setLoading(false);
    }
  }

  async function triggerBackup() {
    setLoading(true);
    setError("");
    try {
      const data = await apiJson("/api/v1/backups?tag=pre_demo", { method: "POST" });
      setReport({ kind: "backup", data });
      refreshBackups();
    } catch (err) {
      setError(`Backup error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleRestore(filename) {
    if (!window.confirm(`Restore database from ${filename}? Current unsaved changes since that backup will be replaced.`)) {
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await apiJson(
        `/api/v1/backups/restore?filename=${encodeURIComponent(filename)}`,
        { method: "POST" }
      );
      setReport({ kind: "restore", data });
    } catch (err) {
      setError(`Restore error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className="card section-block card-accent-indigo">
        <div className="card-header wrap-header">
          <div className="kpi-title-group">
            <span className="kpi-icon icon-indigo" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
                <path d="M16 13H8" />
                <path d="M16 17H8" />
              </svg>
            </span>
            <h2>
              {isAdmin ? "Reports, CSV Export & Database Backups" : "Reports & CSV Export"}
            </h2>
          </div>
          <div className="btn-row">
            <button
              type="button"
              className="btn"
              onClick={() =>
                loadReport("summary", `/api/v1/reports/summary?data_source=${mode}&period=daily`)
              }
            >
              Daily Summary
            </button>
            <button
              type="button"
              className="btn"
              onClick={() =>
                loadReport("summary", `/api/v1/reports/summary?data_source=${mode}&period=weekly`)
              }
            >
              Weekly Summary
            </button>
            <button
              type="button"
              className="btn"
              onClick={() =>
                loadReport("testrun", `/api/v1/reports/test-run?data_source=${mode}`)
              }
            >
              Test-Run Report
            </button>
            <button type="button" className="btn btn-primary" onClick={handleCsvExport}>
              Export CSV
            </button>
            {isAdmin && (
              <button type="button" className="btn" onClick={triggerBackup}>
                Create DB Backup
              </button>
            )}
          </div>
        </div>

        <div className="report-panel">
          {loading && <p className="muted">Loading...</p>}
          {error && <p className="form-feedback-error">Error: {error}</p>}
          {!loading && !error && !report && (
            <p className="muted">
              Select a report or export CSV. All reports preserve the active data_source mode.
            </p>
          )}

          {!loading && !error && report?.kind === "summary" && (
            <>
              <div className="report-summary-grid">
                <div className="report-stat">
                  <span>Mode</span>
                  <strong>
                    {String(report.data.data_source).toUpperCase()} ({report.data.period})
                  </strong>
                </div>
                <div className="report-stat">
                  <span>Messages</span>
                  <strong>{report.data.message_count}</strong>
                </div>
                <div className="report-stat">
                  <span>Temp Min / Mean / Max</span>
                  <strong>
                    {report.data.temperature_stats?.min_c ?? "—"} /{" "}
                    {report.data.temperature_stats?.mean_c ?? "—"} /{" "}
                    {report.data.temperature_stats?.max_c ?? "—"} °C
                  </strong>
                </div>
                <div className="report-stat">
                  <span>MQ-4 Trend Min / Mean / Max</span>
                  <strong>
                    {report.data.gas_trend_stats?.mq4_trend_percent?.min ?? "—"} /{" "}
                    {report.data.gas_trend_stats?.mq4_trend_percent?.mean ?? "—"} /{" "}
                    {report.data.gas_trend_stats?.mq4_trend_percent?.max ?? "—"} %
                  </strong>
                </div>
                <div className="report-stat">
                  <span>MQ-135 Trend Min / Mean / Max</span>
                  <strong>
                    {report.data.gas_trend_stats?.mq135_trend_percent?.min ?? "—"} /{" "}
                    {report.data.gas_trend_stats?.mq135_trend_percent?.mean ?? "—"} /{" "}
                    {report.data.gas_trend_stats?.mq135_trend_percent?.max ?? "—"} %
                  </strong>
                </div>
                <div className="report-stat">
                  <span>Invalid Temp Readings</span>
                  <strong>{report.data.temperature_stats?.invalid_samples ?? 0}</strong>
                </div>
                <div className="report-stat">
                  <span>Data Gaps</span>
                  <strong>{report.data.gap_count}</strong>
                </div>
                <div className="report-stat">
                  <span>Alerts in Window</span>
                  <strong>{(report.data.alerts || []).length}</strong>
                </div>
                <div className="report-stat">
                  <span>Operator Logs</span>
                  <strong>{(report.data.operator_logs || []).length}</strong>
                </div>
              </div>
              <div className="muted small-mt">
                Window: {formatTime(report.data.start)} → {formatTime(report.data.end)}
              </div>
              <details className="raw-details">
                <summary>View Raw JSON</summary>
                <pre>{JSON.stringify(report.data, null, 2)}</pre>
              </details>
            </>
          )}

          {!loading && !error && report?.kind === "testrun" && (
            <>
              <div className="report-summary-grid">
                <div className="report-stat">
                  <span>Mode</span>
                  <strong>{String(report.data.data_source).toUpperCase()}</strong>
                </div>
                <div className="report-stat">
                  <span>Messages Received</span>
                  <strong>
                    {report.data.received_messages} / {report.data.expected_messages ?? "—"}
                  </strong>
                </div>
                <div className="report-stat">
                  <span>Estimated Uptime</span>
                  <strong>
                    {report.data.estimated_uptime_percent !== null
                      ? `${report.data.estimated_uptime_percent}%`
                      : "—"}
                  </strong>
                </div>
              </div>
              <h4 className="report-subhead">Manual vs. Sensor Temperature Comparison</h4>
              {report.data.manual_vs_sensor_temperature?.length > 0 ? (
                <table className="mini-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Manual (°C)</th>
                      <th>Sensor (°C)</th>
                      <th>Diff</th>
                      <th>Operator</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.data.manual_vs_sensor_temperature.map((c, idx) => (
                      <tr key={idx}>
                        <td>{formatTime(c.recorded_at)}</td>
                        <td>{c.manual_temp_c}</td>
                        <td>{c.sensor_temp_c ?? "—"}</td>
                        <td>{c.delta_c ?? "—"}</td>
                        <td>{c.operator}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="muted">No manual thermometer checks in this window.</p>
              )}
              <details className="raw-details">
                <summary>View Raw JSON</summary>
                <pre>{JSON.stringify(report.data, null, 2)}</pre>
              </details>
            </>
          )}

          {!loading && !error && report?.kind === "backup" && (
            <div>
              <strong>Backup created &amp; integrity verified:</strong>{" "}
              <code>{report.data.backup_file}</code>
            </div>
          )}

          {!loading && !error && report?.kind === "restore" && (
            <div>
              <strong>Database restored &amp; integrity verified from:</strong>{" "}
              <code>{report.data.backup_file}</code>
            </div>
          )}
        </div>
      </section>

      {isAdmin && (
      <section className="card section-block card-accent-emerald">
        <div className="card-header">
          <div className="kpi-title-group">
            <span className="kpi-icon icon-emerald" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <ellipse cx="12" cy="5" rx="9" ry="3" />
                <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
                <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3" />
              </svg>
            </span>
            <h2>Available SQLite Backups</h2>
          </div>
          <button type="button" className="btn" onClick={refreshBackups}>
            Refresh List
          </button>
        </div>
        {backups.length > 0 ? (
          <div className="mini-table-wrap table-tall">
            <table className="mini-table">
              <thead>
                <tr>
                  <th>Backup File</th>
                  <th>Size</th>
                  <th>Modified</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {backups.map((b) => (
                  <tr key={b.filename}>
                    <td>
                      <code>{b.filename}</code>
                    </td>
                    <td>{Math.max(1, Math.round(b.size_bytes / 1024))} KB</td>
                    <td title={b.modified_at}>{formatTime(b.modified_at)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleRestore(b.filename)}
                      >
                        Restore
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            No backups yet. Click &ldquo;Create DB Backup&rdquo; above.
          </div>
        )}
      </section>
      )}
    </>
  );
}
