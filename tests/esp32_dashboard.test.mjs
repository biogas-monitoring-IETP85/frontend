import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import esbuild from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_ROOT = path.resolve(__dirname, "..");
const TEST_BUNDLE_DIR = path.join(FRONTEND_ROOT, "node_modules", ".biogas-test-bundles");
fs.mkdirSync(TEST_BUNDLE_DIR, { recursive: true });

// Provide minimal browser globals for api.js & components during SSR/unit tests
const storageMap = new Map();
globalThis.window = {
  sessionStorage: {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
  },
  confirm: () => true,
};

function loadFrontendModule(relPath) {
  const entry = path.join(FRONTEND_ROOT, relPath);
  const safeName = relPath.replace(/[^a-zA-Z0-9]/g, "_") + ".mjs";
  const outFile = path.join(TEST_BUNDLE_DIR, safeName);
  esbuild.buildSync({
    entryPoints: [entry],
    outfile: outFile,
    bundle: true,
    platform: "node",
    format: "esm",
    packages: "external",
    jsx: "automatic",
    define: {
      "import.meta.env.PROD": "false",
      "import.meta.env.VITE_API_BASE_URL": '""',
      "import.meta.env.VITE_API_TIMEOUT_MS": '"5000"',
    },
  });
  return import(pathToFileURL(outFile).href);
}

test.after(() => {
  fs.rmSync(TEST_BUNDLE_DIR, { recursive: true, force: true });
});

const [
  apiMod,
  { default: KpiGrid },
  { default: Topbar },
  { default: HistoryCharts },
  { default: OperatorForms },
  { default: AlertsSection },
  { default: Sidebar },
  { default: LoginPage },
  { default: RegisterPage },
] = await Promise.all([
  loadFrontendModule("src/api.js"),
  loadFrontendModule("src/components/KpiGrid.jsx"),
  loadFrontendModule("src/components/Topbar.jsx"),
  loadFrontendModule("src/components/HistoryCharts.jsx"),
  loadFrontendModule("src/components/OperatorForms.jsx"),
  loadFrontendModule("src/components/AlertsSection.jsx"),
  loadFrontendModule("src/components/Sidebar.jsx"),
  loadFrontendModule("src/components/LoginPage.jsx"),
  loadFrontendModule("src/components/RegisterPage.jsx"),
]);

function makeRealDashboardData(overrides = {}) {
  return {
    data_source: "real",
    device_id: "DIG-01",
    has_messages: true,
    offline: false,
    last_message_age_s: 12,
    led_state: "NORMAL",
    gas_warming_up: false,
    decoded_status: [],
    latest_reading: {
      device_id: "DIG-01",
      seq: 7,
      effective_ts: "2026-12-25T10:00:00Z",
      ts_source: "unsynchronized",
      reactor_temp: 32.5,
      temperature_valid: true,
      mq4_trend_percent: 45.2,
      mq135_trend_percent: 60.3,
      mq4_volts: 2.26,
      mq135_volts: 3.01,
      mq4_mv: null,
      mq135_mv: null,
      samples: 5,
    },
    temp_trend_6h: { available: false, reason: "Needs 6 hours of data" },
    temp_rate_of_change_1h: { available: false, reason: "Needs 1 hour of data" },
    retention_countdown: { available: false },
    days_since_feeding: { available: false },
    daily_gas_estimate: { available: false, missing_parameters: [] },
    manual_gas_bag: null,
    config: { dashboard_refresh_s: 5 },
    ...overrides,
  };
}

test("KpiGrid displays real ESP32 temperature, normalized % trends, validity, and 5-sample median", () => {
  const html = renderToStaticMarkup(
    React.createElement(KpiGrid, {
      data: makeRealDashboardData(),
      deviceStatus: {
        device_id: "DIG-01",
        status: "ONLINE",
        connection_status: "ONLINE",
        connected: true,
        polling_enabled: true,
        poll_interval_seconds: 60,
        last_successful_poll: "2026-12-25T10:00:00Z",
        last_error: null,
      },
      mode: "real",
      isAdmin: true,
    })
  );

  assert.match(html, /32\.50 °C/);
  assert.match(html, /Temperature Valid/);
  assert.match(html, /5-sample median/);
  assert.match(html, /MQ-4 Methane Trend/);
  assert.match(html, /45\.2%/);
  assert.match(html, /not calibrated CH₄/);
  assert.match(html, /Output 2\.26 V/);
  assert.match(html, /MQ-135 Gas Trend/);
  assert.match(html, /60\.3%/);
  assert.match(html, /not H₂S ppm/);
  assert.match(html, /Output 3\.01 V/);
  assert.match(html, /ESP32 Online/);
  assert.match(html, /Poll interval: <strong>60s<\/strong>/);
  assert.match(html, /Target 30-35 °C/);
  assert.match(html, /temp-band-track/);
  assert.doesNotMatch(html, /All Sensors OK/);
  assert.doesNotMatch(html, /unsynchronized/);
  assert.doesNotMatch(html, /led-normal">NORMAL</);
  assert.doesNotMatch(html, /—/);

  const espBandHtml = renderToStaticMarkup(
    React.createElement(KpiGrid, {
      data: makeRealDashboardData({
        latest_reading: {
          device_id: "DIG-01",
          seq: 9,
          effective_ts: "2026-12-26T09:00:00Z",
          reactor_temp: 29.88,
          temperature_valid: true,
          esp32_temp_min: 15,
          esp32_temp_max: 40,
          mq4_trend_percent: 100.0,
          mq135_trend_percent: 100.0,
          mq4_volts: 6.29,
          mq135_volts: 6.29,
          samples: null,
        },
      }),
      deviceStatus: {
        device_id: "DIG-01",
        status: "ONLINE",
        connection_status: "ONLINE",
        connected: true,
        poll_interval_seconds: 60,
      },
      mode: "real",
    })
  );
  assert.match(espBandHtml, /Target 15-40 °C/);
  assert.match(espBandHtml, /Output 6\.29 V \(&gt;5V\)/);
  assert.match(espBandHtml, /marker-ok/);
});

test("KpiGrid handles invalid/null temperature and SENSOR_FAULT without fabricating readings", () => {
  const badData = makeRealDashboardData({
    led_state: "ERROR",
    latest_reading: {
      device_id: "DIG-01",
      seq: 8,
      effective_ts: "2026-12-25T10:01:00Z",
      ts_source: "unsynchronized",
      reactor_temp: null,
      temperature_valid: false,
      mq4_trend_percent: 44.0,
      mq135_trend_percent: 59.0,
      samples: 5,
    },
  });

  const html = renderToStaticMarkup(
    React.createElement(KpiGrid, {
      data: badData,
      deviceStatus: {
        device_id: "DIG-01",
        status: "SENSOR_FAULT",
        connection_status: "ONLINE",
        connected: true,
        sensor_fault: true,
        polling_enabled: true,
        poll_interval_seconds: 60,
      },
      mode: "real",
    })
  );

  assert.match(html, /SENSOR FAULT/);
  assert.match(html, /Temperature Invalid \(Sensor Fault\)/);
  assert.match(html, /ESP32 Online/);
  assert.match(html, /Sensor Fault/);
});

test("Topbar renders ESP32 Online, Offline, Connecting, Waiting, and Temperature Sensor Fault states", () => {
  const baseProps = {
    activeTab: "overview",
    mode: "real",
    currentData: makeRealDashboardData(),
    countdown: 5,
    onRefresh: () => {},
    user: { full_name: "Lab Admin", email: "admin@aastu.edu.et", role: "admin" },
    onLogout: () => {},
    isAdmin: true,
  };

  const onlineHtml = renderToStaticMarkup(
    React.createElement(Topbar, {
      ...baseProps,
      deviceStatus: { status: "ONLINE", connection_status: "ONLINE", connected: true, poll_interval_seconds: 60 },
    })
  );
  assert.match(onlineHtml, /ESP32 Online/);
  assert.match(onlineHtml, /topbar-mode-real">Real</);
  assert.doesNotMatch(onlineHtml, /status-ok">NORMAL</);

  const offlineHtml = renderToStaticMarkup(
    React.createElement(Topbar, {
      ...baseProps,
      deviceStatus: {
        status: "OFFLINE",
        connection_status: "OFFLINE",
        connected: false,
        last_error: "Connection refused",
        poll_interval_seconds: 60,
      },
    })
  );
  assert.match(offlineHtml, /ESP32 Offline/);
  assert.match(offlineHtml, /Connection refused/);

  const connectingHtml = renderToStaticMarkup(
    React.createElement(Topbar, {
      ...baseProps,
      deviceStatus: { status: "CONNECTING", connection_status: "WAITING_FOR_FIRST_READING", connected: false },
    })
  );
  assert.match(connectingHtml, /Connecting/);

  const waitingHtml = renderToStaticMarkup(
    React.createElement(Topbar, {
      ...baseProps,
      deviceStatus: { status: "WAITING_FOR_FIRST_READING", connection_status: "WAITING_FOR_FIRST_READING", connected: false },
    })
  );
  assert.match(waitingHtml, /Waiting for first reading/);

  const faultHtml = renderToStaticMarkup(
    React.createElement(Topbar, {
      ...baseProps,
      deviceStatus: { status: "SENSOR_FAULT", connection_status: "ONLINE", connected: true, sensor_fault: true },
    })
  );
  assert.match(faultHtml, /ESP32 Online/);
  assert.match(faultHtml, /Temperature Sensor Fault/);
});

test("HistoryCharts displays normalized % and Volts (no mV) across REAL, SIMULATED, and REPLAY modes", () => {
  const realHist = {
    reporting_interval_s: 60,
    gaps: [],
    readings: [
      { effective_ts: "2026-12-25T10:00:00Z", reactor_temp: 32.5, mq4_trend_percent: 45.2, mq135_trend_percent: 60.3 },
      { effective_ts: "2026-12-25T10:01:00Z", reactor_temp: null, mq4_trend_percent: 45.8, mq135_trend_percent: 60.9 },
    ],
  };
  const realHtml = renderToStaticMarkup(
    React.createElement(HistoryCharts, { mode: "real", history: realHist, onApplyFilter: () => {}, onClearFilter: () => {} })
  );
  assert.match(realHtml, /MQ-4 Methane Trend \(%\)/);
  assert.match(realHtml, /MQ-135 Gas Trend \(%\)/);
  assert.match(realHtml, /45\.8 %/);
  assert.doesNotMatch(realHtml, /\bmV\b/);

  const simHist = {
    reporting_interval_s: 300,
    gaps: [],
    readings: [{ effective_ts: "2026-12-25T10:00:00Z", reactor_temp: 33.1, mq4_mv: 1420.0, mq135_mv: 880.0 }],
  };
  const simHtml = renderToStaticMarkup(
    React.createElement(HistoryCharts, { mode: "simulated", history: simHist, onApplyFilter: () => {}, onClearFilter: () => {} })
  );
  assert.match(simHtml, /28\.4 %/);
  assert.match(simHtml, /17\.6 %/);
  assert.doesNotMatch(simHtml, /\bmV\b/);

  const simKpiHtml = renderToStaticMarkup(
    React.createElement(KpiGrid, {
      mode: "simulated",
      data: {
        device_id: "SIM-01",
        has_messages: true,
        led_state: "NORMAL",
        latest_reading: {
          effective_ts: "2026-12-29T11:06:00Z",
          reactor_temp: 33.0,
          mq4_mv: 1446.3,
          mq135_mv: 872.3,
          status: 0,
        },
      },
      deviceStatus: null,
    })
  );
  assert.match(simKpiHtml, /28\.9%/);
  assert.match(simKpiHtml, /17\.4%/);
  assert.match(simKpiHtml, /Output 1\.45 V/);
  assert.doesNotMatch(simKpiHtml, /\bmV\b/);

  const replayTopbar = renderToStaticMarkup(
    React.createElement(Topbar, {
      activeTab: "history",
      mode: "replay",
      currentData: makeRealDashboardData({ data_source: "replay" }),
      deviceStatus: null,
      countdown: 5,
      onRefresh: () => {},
      user: { full_name: "Viewer", email: "v@aastu.edu.et", role: "viewer" },
      onLogout: () => {},
      isAdmin: false,
    })
  );
  assert.match(replayTopbar, /topbar-mode-replay">Replay</);
});

test("OperatorForms restricts ESP32 device config and manual poll controls to Admin only", () => {
  const sharedProps = {
    config: {},
    deviceStatus: {
      device_id: "DIG-01",
      status: "ONLINE",
      data_endpoint: "http://192.168.1.105/data",
      last_successful_poll: "2026-12-25T10:00:00Z",
      last_error: null,
    },
    manualReadings: [],
    feedEvents: [],
    onSaved: () => {},
  };

  const adminHtml = renderToStaticMarkup(
    React.createElement(OperatorForms, { ...sharedProps, isAdmin: true })
  );
  assert.match(adminHtml, /ESP32 HTTP Poller/);
  assert.match(adminHtml, /Poll ESP32 Now/);
  assert.match(adminHtml, /Save Device Config/);

  const viewerHtml = renderToStaticMarkup(
    React.createElement(OperatorForms, { ...sharedProps, isAdmin: false })
  );
  assert.match(viewerHtml, /Viewer Read-Only Access/);
  assert.doesNotMatch(viewerHtml, /ESP32 HTTP Poller/);
  assert.doesNotMatch(viewerHtml, /Poll ESP32 Now/);
});

test("Auth pages render and api.js handles device endpoints, auth headers, and API errors", async () => {
  const loginHtml = renderToStaticMarkup(
    React.createElement(LoginPage, { notice: "", onSuccess: () => {}, onGoRegister: () => {} })
  );
  assert.match(loginHtml, /Biogas Digester Monitor/);
  assert.match(loginHtml, /Register as Viewer/);

  const regHtml = renderToStaticMarkup(
    React.createElement(RegisterPage, { onRegistered: () => {}, onBackToLogin: () => {} })
  );
  assert.match(regHtml, /Viewer Registration/);

  const alertsHtml = renderToStaticMarkup(
    React.createElement(AlertsSection, {
      mode: "real",
      alerts: [
        {
          id: 1,
          device_id: "DIG-01",
          alert_type: "controller_offline",
          status: "active",
          details: "Request timed out after 5.0s connecting to http://192.168.1.105/data",
          start_time: "2026-12-25T10:00:00Z",
          clear_time: null,
        },
      ],
      includeCleared: false,
      onToggleCleared: () => {},
      detailed: true,
      isAdmin: true,
    })
  );
  assert.match(alertsHtml, /ESP32 Unreachable/);
  assert.match(alertsHtml, /The server could not connect to the ESP32 over Wi-Fi\./);
  assert.match(alertsHtml, /Request timed out after 5\.0s/);
  assert.doesNotMatch(alertsHtml, /\[ACTIVE\] controller_offline/);

  const sidebarHtml = renderToStaticMarkup(
    React.createElement(Sidebar, {
      activeTab: "overview",
      onSelectTab: () => {},
      activeAlertCount: 1,
      mode: "real",
      onModeChange: () => {},
      isAdmin: true,
      user: { full_name: "abrom", email: "team85@gmail.com", role: "admin" },
      onLogout: () => {},
    })
  );
  assert.match(sidebarHtml, /sidebar-profile/);
  assert.match(sidebarHtml, /abrom/);
  assert.match(sidebarHtml, /admin/);
  assert.match(sidebarHtml, /aria-label="Logout"/);

  apiMod.setAuthToken("tok-abc-123");
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/api/v1/device/status")) {
      return new Response(JSON.stringify({ status: "ONLINE", connected: true }), { status: 200 });
    }
    if (url.endsWith("/api/v1/device/poll")) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }
    if (url.endsWith("/api/v1/device/config")) {
      return new Response(JSON.stringify({ detail: "Admin privileges required." }), { status: 403 });
    }
    throw new TypeError("network down");
  };

  const st = await apiMod.getDeviceStatus();
  assert.equal(st.status, "ONLINE");
  assert.equal(calls[0].init.headers.Authorization, "Bearer tok-abc-123");

  const pollRes = await apiMod.triggerDevicePoll();
  assert.equal(pollRes.ok, true);
  assert.equal(calls[1].init.method, "POST");

  await assert.rejects(
    () => apiMod.updateDeviceConfig({ esp32_url: "http://192.168.1.105" }),
    (err) => err.status === 403 && /Admin privileges required/.test(err.message)
  );

  await assert.rejects(
    () => apiMod.apiJson("/api/v1/health"),
    (err) => err.kind === "network"
  );

  // Proposal alignment: DS18B20 calibration inputs, proposal defaults button, alerts, and voltage toggle
  const adminOpsHtml = renderToStaticMarkup(
    React.createElement(OperatorForms, {
      config: { temp_alarm_min_c: 30, temp_alarm_max_c: 35, temp_cal_gain: 1, temp_cal_offset: 0 },
      deviceStatus: { status: "ONLINE", connected: true },
      manualReadings: [],
      feedEvents: [],
      onSaved: () => {},
      isAdmin: true,
    })
  );
  assert.match(adminOpsHtml, /DS18B20 Gain/);
  assert.match(adminOpsHtml, /DS18B20 Offset/);
  assert.match(adminOpsHtml, /Load Proposal Defaults/);
  assert.match(adminOpsHtml, /Temp Rate Limit/);

  const proposalAlertsHtml = renderToStaticMarkup(
    React.createElement(AlertsSection, {
      mode: "real",
      alerts: [
        {
          id: 2,
          device_id: "DIG-01",
          alert_type: "delayed_onset",
          status: "active",
          details: "3 consecutive readings below 25.0 degC",
          start_time: "2026-12-26T10:00:00Z",
        },
        {
          id: 3,
          device_id: "DIG-01",
          alert_type: "gas_sensor_saturated",
          status: "active",
          details: "MQ-4/MQ-135 input exceeded 5.0 V full scale",
          start_time: "2026-12-26T10:00:00Z",
        },
      ],
      includeCleared: false,
      onToggleCleared: () => {},
      detailed: false,
      isAdmin: true,
    })
  );
  assert.match(proposalAlertsHtml, /Low Temp \/ Delayed Onset Risk/);
  assert.match(proposalAlertsHtml, /Gas Sensor Input Saturated/);

  const chartsVoltsHtml = renderToStaticMarkup(
    React.createElement(HistoryCharts, {
      mode: "real",
      history: {
        reporting_interval_s: 60,
        readings: [
          {
            effective_ts: "2026-12-26T10:00:00Z",
            reactor_temp: 31.2,
            mq4_trend_percent: 100.0,
            mq135_trend_percent: 100.0,
            mq4_volts: 6.29,
            mq135_volts: 6.29,
          },
        ],
        gaps: [],
      },
      onApplyFilter: () => {},
      onClearFilter: () => {},
      detailed: false,
    })
  );
  assert.match(chartsVoltsHtml, /Volts \(V\)/);

  // Verify 1-click simulated & replay API wrappers
  const demoCalls = [];
  globalThis.fetch = async (url, init) => {
    demoCalls.push({ url, init });
    return new Response(JSON.stringify({ ok: true, inserted_count: 36 }), { status: 200 });
  };
  await apiMod.loadSimulatedDemo("out_of_range", 36);
  await apiMod.loadReplayDemo();
  await apiMod.clearDemoData("simulated");
  assert.equal(demoCalls[0].url.endsWith("/api/v1/demo/simulated"), true);
  assert.equal(demoCalls[0].init.method, "POST");
  assert.match(demoCalls[0].init.body, /out_of_range/);
  assert.equal(demoCalls[1].url.endsWith("/api/v1/demo/replay"), true);
  assert.equal(demoCalls[1].init.method, "POST");
  assert.equal(demoCalls[2].url.endsWith("/api/v1/demo/simulated"), true);
  assert.equal(demoCalls[2].init.method, "DELETE");
});
