import { useCallback, useEffect, useRef, useState } from "react";
import { API_CONFIG_ERROR, apiJson, getAuthToken, getDeviceStatus, setAuthToken } from "./api";
import AlertsSection from "./components/AlertsSection";
import HistoryCharts from "./components/HistoryCharts";
import KpiGrid from "./components/KpiGrid";
import LoginPage from "./components/LoginPage";
import OperatorForms from "./components/OperatorForms";
import RegisterPage from "./components/RegisterPage";
import ReportsSection from "./components/ReportsSection";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(() => Boolean(getAuthToken()) && !API_CONFIG_ERROR);
  const [authView, setAuthView] = useState("login");
  const [authNotice, setAuthNotice] = useState("");

  const [activeTab, setActiveTab] = useState("overview");
  const [mode, setMode] = useState("real");
  const [includeCleared, setIncludeCleared] = useState(false);
  const [filterStart, setFilterStart] = useState("");
  const [filterEnd, setFilterEnd] = useState("");

  const [refreshSeconds, setRefreshSeconds] = useState(5);
  const [countdown, setCountdown] = useState(5);
  const [backendError, setBackendError] = useState(API_CONFIG_ERROR);

  const [currentData, setCurrentData] = useState(null);
  const [deviceStatus, setDeviceStatus] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [history, setHistory] = useState(null);
  const [manualReadings, setManualReadings] = useState([]);
  const [feedEvents, setFeedEvents] = useState([]);

  const mountedRef = useRef(true);
  const inFlightRef = useRef(false);
  const pollControllerRef = useRef(null);

  const clearSession = useCallback((noticeText = "") => {
    setAuthToken("");
    if (pollControllerRef.current) {
      pollControllerRef.current.abort();
      pollControllerRef.current = null;
    }
    setUser(null);
    setCurrentData(null);
    setDeviceStatus(null);
    setAlerts([]);
    setHistory(null);
    setManualReadings([]);
    setFeedEvents([]);
    setBackendError(API_CONFIG_ERROR);
    setAuthView("login");
    setAuthNotice(noticeText);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const token = getAuthToken();
    if (!token || API_CONFIG_ERROR) {
      setAuthChecking(false);
      return () => {
        mountedRef.current = false;
      };
    }

    apiJson("/api/v1/auth/me")
      .then((res) => {
        if (!mountedRef.current) return;
        setUser(res.user);
      })
      .catch(() => {
        if (!mountedRef.current) return;
        clearSession("");
      })
      .finally(() => {
        if (mountedRef.current) setAuthChecking(false);
      });

    return () => {
      mountedRef.current = false;
      if (pollControllerRef.current) {
        pollControllerRef.current.abort();
      }
    };
  }, [clearSession]);

  const refreshAll = useCallback(async () => {
    if (!user) return;
    if (API_CONFIG_ERROR) {
      setBackendError(API_CONFIG_ERROR);
      return;
    }
    if (inFlightRef.current) {
      return;
    }

    inFlightRef.current = true;
    const controller = new AbortController();
    pollControllerRef.current = controller;

    const histParams = new URLSearchParams({ data_source: mode });
    if (filterStart) histParams.set("start", filterStart);
    if (filterEnd) histParams.set("end", filterEnd);

    try {
      const reqOpts = { signal: controller.signal };
      const [cur, devStatus, al, hist, man, feeds] = await Promise.all([
        apiJson(`/api/v1/dashboard/current?data_source=${mode}`, reqOpts),
        getDeviceStatus(reqOpts),
        apiJson(`/api/v1/alerts?data_source=${mode}&include_cleared=${includeCleared}`, reqOpts),
        apiJson(`/api/v1/readings/history?${histParams.toString()}`, reqOpts),
        apiJson("/api/v1/manual-readings", reqOpts),
        apiJson("/api/v1/feed-events", reqOpts),
      ]);
      if (!mountedRef.current) return;
      const nextRefresh = Number(cur?.config?.dashboard_refresh_s || 5);
      setRefreshSeconds(nextRefresh);
      setCountdown(nextRefresh);
      setBackendError("");
      setCurrentData(cur);
      setDeviceStatus(devStatus);
      setAlerts(al.alerts || []);
      setHistory(hist);
      setManualReadings(man.manual_readings || []);
      setFeedEvents(feeds.feed_events || []);
    } catch (err) {
      if (!mountedRef.current || err?.kind === "abort") {
        return;
      }
      if (err?.status === 401) {
        clearSession("Session expired. Please sign in again.");
        return;
      }
      setBackendError(
        err?.kind === "config" || err?.kind === "timeout" || err?.kind === "network"
          ? err.message
          : `Dashboard update failed: ${err.message}`
      );
      setCountdown(refreshSeconds);
      console.error("Dashboard refresh failed:", err);
    } finally {
      inFlightRef.current = false;
      if (pollControllerRef.current === controller) {
        pollControllerRef.current = null;
      }
    }
  }, [user, mode, includeCleared, filterStart, filterEnd, refreshSeconds, clearSession]);

  useEffect(() => {
    if (user) {
      refreshAll();
    }
  }, [user, refreshAll]);

  useEffect(() => {
    if (!user) return undefined;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [user]);

  useEffect(() => {
    if (user && countdown === 0 && !API_CONFIG_ERROR) {
      refreshAll();
    }
  }, [user, countdown, refreshAll]);

  async function handleLogout() {
    try {
      await apiJson("/api/v1/auth/logout", { method: "POST" });
    } catch {
      // Clear local session regardless of network outcome
    }
    clearSession("You have been signed out.");
  }

  if (authChecking) {
    return (
      <div className="auth-shell">
        <div className="card auth-card">
          <p className="muted" style={{ margin: 0, textAlign: "center" }}>
            Checking authentication session...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    if (authView === "register") {
      return (
        <RegisterPage
          onRegistered={(msg) => {
            setAuthNotice(msg);
            setAuthView("login");
          }}
          onBackToLogin={() => {
            setAuthNotice("");
            setAuthView("login");
          }}
        />
      );
    }
    return (
      <LoginPage
        notice={authNotice}
        onSuccess={(loggedInUser) => {
          setAuthNotice("");
          setActiveTab("overview");
          setUser(loggedInUser);
        }}
        onGoRegister={() => {
          setAuthNotice("");
          setAuthView("register");
        }}
      />
    );
  }

  const isAdmin = user.role === "admin";
  const activeAlerts = currentData?.active_alerts || [];

  return (
    <div className="app-shell" data-mode={mode}>
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeAlertCount={activeAlerts.length}
        mode={mode}
        onModeChange={(nextMode) => setMode(nextMode)}
        isAdmin={isAdmin}
      />

      <div className="main-area">
        <Topbar
          activeTab={activeTab}
          mode={mode}
          currentData={currentData}
          deviceStatus={deviceStatus}
          countdown={countdown}
          onRefresh={refreshAll}
          user={user}
          onLogout={handleLogout}
          isAdmin={isAdmin}
        />

        <main className="container">
          {backendError && (
            <section className="alert-item section-block" role="alert">
              <strong>
                {API_CONFIG_ERROR ? "API Configuration Error:" : "Backend Connection Issue:"}
              </strong>{" "}
              {backendError}
            </section>
          )}

          {activeTab === "overview" && (
            <>
              {!backendError && mode === "real" && currentData && !currentData.has_messages ? (
                <section
                  className={
                    deviceStatus?.connection_status === "OFFLINE"
                      ? "alert-item section-block"
                      : "welcome-banner section-block"
                  }
                  role="status"
                >
                  <div>
                    <strong>
                      {deviceStatus?.connection_status === "OFFLINE"
                        ? `ESP32 Offline (${deviceStatus.device_id}) — No readings yet`
                        : "Waiting for physical ESP32 readings in REAL mode"}
                    </strong>
                    <div className="muted" style={{ fontSize: "0.82rem", marginTop: "0.15rem" }}>
                      {deviceStatus?.connection_status === "OFFLINE"
                        ? deviceStatus.last_error ||
                          `Cannot reach ${deviceStatus.esp32_url}/data.`
                        : deviceStatus?.polling_enabled
                          ? `Polling ${deviceStatus.esp32_url}/data every ${deviceStatus.poll_interval_seconds}s.`
                          : "Background polling is paused. Enable it in Process Records & Config."}
                    </div>
                  </div>
                  <div className="banner-actions">
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setActiveTab("operations")}
                      >
                        Configure ESP32 →
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setMode("simulated")}
                    >
                      View SIMULATED Demo →
                    </button>
                  </div>
                </section>
              ) : (
                activeAlerts.length > 0 && (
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
                )
              )}

              <KpiGrid
                data={currentData}
                deviceStatus={deviceStatus}
                mode={mode}
                onNavigate={setActiveTab}
                isAdmin={isAdmin}
              />

              <HistoryCharts
                mode={mode}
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
              isAdmin={isAdmin}
            />
          )}

          {activeTab === "history" && (
            <HistoryCharts
              mode={mode}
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
              deviceStatus={deviceStatus}
              manualReadings={manualReadings}
              feedEvents={feedEvents}
              onSaved={refreshAll}
              isAdmin={isAdmin}
            />
          )}

          {activeTab === "reports" && (
            <ReportsSection
              mode={mode}
              filterStart={filterStart}
              filterEnd={filterEnd}
              isAdmin={isAdmin}
            />
          )}
        </main>
      </div>
    </div>
  );
}
