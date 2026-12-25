import { useState } from "react";
import { formatTime } from "../utils/format";
import TimeSeriesChart from "./TimeSeriesChart";

const PRESETS = [
  { id: "all", label: "All", hours: null },
  { id: "1h", label: "1h", hours: 1 },
  { id: "6h", label: "6h", hours: 6 },
  { id: "24h", label: "24h", hours: 24 },
  { id: "7d", label: "7d", hours: 168 },
];

export default function HistoryCharts({
  mode = "real",
  history,
  onApplyFilter,
  onClearFilter,
  detailed = false,
}) {
  const [activePreset, setActivePreset] = useState("all");
  const [showCustom, setShowCustom] = useState(false);
  const [startInput, setStartInput] = useState("");
  const [endInput, setEndInput] = useState("");

  const readings = history?.readings || [];
  const gaps = history?.gaps || [];
  const reportingIntervalS = history?.reporting_interval_s || (mode === "real" ? 60 : 300);
  const hasTrendPercent = readings.some(
    (r) => r.mq4_trend_percent !== null && r.mq4_trend_percent !== undefined
  );
  const hasMv = readings.some((r) => r.mq4_mv !== null && r.mq4_mv !== undefined);
  const useTrendPercent = mode === "real" || hasTrendPercent || !hasMv;

  function selectPreset(preset) {
    setActivePreset(preset.id);
    if (!preset.hours) {
      setStartInput("");
      setEndInput("");
      onClearFilter();
      return;
    }
    const anchorMs =
      readings.length > 0 ? Date.parse(readings[readings.length - 1].effective_ts) : Date.now();
    const startIso = new Date(anchorMs - preset.hours * 3600 * 1000).toISOString().slice(0, 19) + "Z";
    const endIso = new Date(anchorMs + 60 * 1000).toISOString().slice(0, 19) + "Z";
    onApplyFilter(startIso, endIso);
  }

  function handleCustomSubmit(e) {
    e.preventDefault();
    setActivePreset("custom");
    onApplyFilter(
      startInput ? `${startInput}:00Z` : "",
      endInput ? `${endInput}:59Z` : ""
    );
  }

  return (
    <section className="card section-block card-accent-sky">
      <div className="card-header wrap-header">
        <div className="kpi-title-group">
          <span className="kpi-icon icon-sky" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 3v18h18" />
              <path d="m19 9-5 5-4-4-3 3" />
            </svg>
          </span>
          <div>
            <h2>Historical Trends</h2>
            <p className="muted" style={{ margin: "0.15rem 0 0", fontSize: "0.82rem" }}>
              Hover over any curve to inspect values. Missing intervals appear as shaded gaps (no interpolation).
            </p>
          </div>
        </div>

        <div className="filter-bar">
          <div className="preset-pills" role="group" aria-label="Time range presets">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`preset-btn ${activePreset === p.id ? "preset-btn-active" : ""}`}
                onClick={() => selectPreset(p)}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              className={`preset-btn ${showCustom || activePreset === "custom" ? "preset-btn-active" : ""}`}
              onClick={() => setShowCustom((v) => !v)}
            >
              Custom
            </button>
          </div>
        </div>
      </div>

      {showCustom && (
        <form className="filter-bar custom-filter-row" onSubmit={handleCustomSubmit}>
          <label>
            From (UTC):{" "}
            <input
              type="datetime-local"
              value={startInput}
              onChange={(e) => setStartInput(e.target.value)}
            />
          </label>
          <label>
            To (UTC):{" "}
            <input
              type="datetime-local"
              value={endInput}
              onChange={(e) => setEndInput(e.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-primary">
            Apply
          </button>
        </form>
      )}

      <div className={detailed ? "charts-grid charts-grid-detailed" : "charts-grid"}>
        <TimeSeriesChart
          title="Reactor Temperature (°C)"
          readings={readings}
          field="reactor_temp"
          color="#e11d48"
          accentClass="chart-accent-rose"
          unit="°C"
          reportingIntervalS={reportingIntervalS}
          height={detailed ? 225 : 205}
        />
        <TimeSeriesChart
          title={
            useTrendPercent
              ? "MQ-4 Methane-related Sensor Trend (%)"
              : "MQ-4 Methane Relative Trend (mV)"
          }
          readings={readings}
          field={useTrendPercent ? "mq4_trend_percent" : "mq4_mv"}
          color="#059669"
          accentClass="chart-accent-emerald"
          unit={useTrendPercent ? "%" : "mV"}
          reportingIntervalS={reportingIntervalS}
          height={detailed ? 225 : 205}
        />
        <TimeSeriesChart
          title={
            useTrendPercent
              ? "MQ-135 Gas Sensor Trend (%)"
              : "MQ-135 Relative Gas Trend (mV)"
          }
          readings={readings}
          field={useTrendPercent ? "mq135_trend_percent" : "mq135_mv"}
          color="#0284c7"
          accentClass="chart-accent-sky"
          unit={useTrendPercent ? "%" : "mV"}
          reportingIntervalS={reportingIntervalS}
          height={detailed ? 225 : 205}
        />
      </div>

      <div className="muted small-mt">
        {gaps.length > 0
          ? `Detected ${gaps.length} data gap(s) in selected range. Latest gap: ${formatTime(
              gaps[gaps.length - 1].start
            )} → ${formatTime(gaps[gaps.length - 1].end)} (${Math.round(
              gaps[gaps.length - 1].duration_s / 60
            )} min).`
          : `Showing ${readings.length} readings with no reporting gaps.`}
      </div>

      {detailed && gaps.length > 0 && (
        <div className="mini-table-wrap table-tall" style={{ marginTop: "0.85rem" }}>
          <table className="mini-table">
            <thead>
              <tr>
                <th>Gap Start</th>
                <th>Gap End</th>
                <th>Duration</th>
              </tr>
            </thead>
            <tbody>
              {gaps.map((g, i) => (
                <tr key={i}>
                  <td title={g.start}>{formatTime(g.start)}</td>
                  <td title={g.end}>{formatTime(g.end)}</td>
                  <td>{Math.round(g.duration_s / 60)} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
