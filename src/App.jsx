import { useCallback, useEffect, useState } from "react";
import { apiJson } from "./api";
import AlertsSection from "./components/AlertsSection";
import HistoryCharts from "./components/HistoryCharts";
import KpiGrid from "./components/KpiGrid";
import OperatorForms from "./components/OperatorForms";
import ReportsSection from "./components/ReportsSection";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";

export default function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [mode, setMode] = useState("real");
  const [includeCleared, setIncludeCleared] = useState(false);
  const [filterStart, setFilterStart] = useState("");
  const [filterEnd, setFilterEnd] = useState("");

  const [refreshSeconds, setRefreshSeconds] = useState(5);
  const [countdown, setCountdown] = useState(5);
  const [backendError, setBackendError] = useState("");

  const [currentData, setCurrentData] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [history, setHistory] = useState(null);
  const [manualReadings, setManualReadings] = useState([]);
  const [feedEvents, setFeedEvents] = useState([]);

  const refreshAll = useCallback(async () => {
    const histParams = new URLSearchParams({ data_source: mode });
    if (filterStart) histParams.set("start", filterStart);
    if (filterEnd) histParams.set("end", filterEnd);

    try {
      const [cur, al, hist, man, feeds] = await Promise.all([
        apiJson(`/api/v1/dashboard/current?data_source=${mode}`),
        apiJson(`/api/v1/alerts?data_source=${mode}&include_cleared=${includeCleared}`),
        apiJson(`/api/v1/readings/history?${histParams.toString()}`),
        apiJson("/api/v1/manual-readings"),
        apiJson("/api/v1/feed-events"),
      ]);
      const nextRefresh = Number(cur?.config?.dashboard_refresh_s || 5);
      setRefreshSeconds(nextRefresh);
      setCountdown(nextRefresh);
      setBackendError("");
      setCurrentData(cur);
      setAlerts(al.alerts || []);
      setHistory(hist);
      setManualReadings(man.manual_readings || []);
      setFeedEvents(feeds.feed_events || []);
    } catch (err) {
      setBackendError(
        err instanceof TypeError
          ? "Cannot reach backend API (port 8000). Start the backend server: cd backend && python main.py"
          : `Dashboard update failed: ${err.message}`
      );
      setCountdown(refreshSeconds);
      console.error("Dashboard refresh failed:", err);
    }
  }, [mode, includeCleared, filterStart, filterEnd, refreshSeconds]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (countdown === 0) {
      refreshAll();
    }
  }, [countdown, refreshAll]);

  const activeAlerts = currentData?.active_alerts || [];

  return (
    <div className="app-shell" data-mode={mode}>
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeAlertCount={activeAlerts.length}
        mode={mode}
        onModeChange={(nextMode) => setMode(nextMode)}
      />

      <div className="main-area">
        <Topbar
          activeTab={activeTab}
          mode={mode}
          currentData={currentData}
          countdown={countdown}
          onRefresh={refreshAll}
        />

        <main className="container">
          {backendError && (
            <section className="alert-item section-block" role="alert">
              <strong>Backend Disconnected:</strong> {backendError}
            </section>
          )}

          {activeTab === "overview" && (
            <>
              {!backendError && currentData && !currentData.has_messages && mode === "real" && (
                <section className="welcome-banner section-block">
                  <div>
                    <strong>No physical ESP32 readings yet in REAL mode.</strong>
                    <div className="muted" style={{ fontSize: "0.84rem", marginTop: "0.15rem" }}>
                      Connect your ESP32 to send live sensor data, or switch to SIMULATED mode to
                      explore sample digester data right now.
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setMode("simulated")}
                  >
                    View SIMULATED Demo →
                  </button>
                </section>
              )}

              {activeAlerts.length > 0 && (
                <section className="alert-item section-block">
                  <div>
                    <strong>
                      {activeAlerts.length} Active Alert{activeAlerts.length > 1 ? "s" : ""} (
                      {mode.toUpperCase()}):
                    </strong>{" "}
                    {activeAlerts.map((a) => a.alert_type).join(", ")}
                  </div>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setActiveTab("alerts")}
                  >
                    Open Alerts →
                  </button>
                </section>
              )}

              <KpiGrid data={currentData} onNavigate={setActiveTab} />

              <HistoryCharts
                history={history}
                onApplyFilter={(start, end) => {
                  setFilterStart(start);
                  setFilterEnd(end);
                }}
                onClearFilter={() => {
                  setFilterStart("");
                  setFilterEnd("");
                }}
              />
            </>
          )}

          {activeTab === "alerts" && (
            <AlertsSection
              mode={mode}
              alerts={alerts}
              includeCleared={includeCleared}
              onToggleCleared={setIncludeCleared}
              detailed
            />
          )}

          {activeTab === "history" && (
            <HistoryCharts
              history={history}
              onApplyFilter={(start, end) => {
                setFilterStart(start);
                setFilterEnd(end);
              }}
              onClearFilter={() => {
                setFilterStart("");
                setFilterEnd("");
              }}
              detailed
            />
          )}

          {activeTab === "operations" && (
            <OperatorForms
              config={currentData?.config}
              manualReadings={manualReadings}
              feedEvents={feedEvents}
              onSaved={refreshAll}
            />
          )}

          {activeTab === "reports" && (
            <ReportsSection mode={mode} filterStart={filterStart} filterEnd={filterEnd} />
          )}
        </main>
      </div>
    </div>
  );
}
