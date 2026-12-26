import { PARAM_LABELS, formatAge, formatTime } from "../utils/format";

export default function KpiGrid({ data, deviceStatus, mode = "real", onNavigate, isAdmin = false }) {
  const latest = data?.latest_reading || null;
  const trend6h = data?.temp_trend_6h;
  const roc1h = data?.temp_rate_of_change_1h;
  const ret = data?.retention_countdown;
  const feed = data?.days_since_feeding;
  const est = data?.daily_gas_estimate;
  const mg = data?.manual_gas_bag;

  let trendText = data?.has_messages ? "6h: < 6h data" : "6h: No data";
  let trendTone = "neutral";
  if (trend6h?.available) {
    const s = trend6h.slope_c_per_hour;
    const arrow = s > 0.05 ? "↑" : s < -0.05 ? "↓" : "→";
    trendTone = s > 0.05 ? "up" : s < -0.05 ? "down" : "neutral";
    trendText = `6h: ${arrow} ${s >= 0 ? "+" : ""}${s} °C/h`;
  }

  let rocText = data?.has_messages ? "1h: < 1h data" : "1h: No data";
  if (roc1h?.available) {
    const r = roc1h.rate_c_per_hour;
    rocText = `1h: ${r >= 0 ? "+" : ""}${r} °C/h`;
  }

  const isRealMode = mode === "real";
  const ledState = !isRealMode ? data?.led_state || "WARNING" : null;
  const ledClass = ledState ? `led-badge led-${String(ledState).toLowerCase()}` : "";
  const warmingUp = !isRealMode && Boolean(data?.gas_warming_up);

  const hasTemp = latest?.reactor_temp !== null && latest?.reactor_temp !== undefined;
  const tempValidFlag =
    latest?.temperature_valid === true
      ? true
      : latest?.temperature_valid === false
        ? false
        : hasTemp;
  const tempFault = Boolean(
    (latest && !tempValidFlag) || (isRealMode && deviceStatus?.sensor_fault)
  );
  const sampleCount = latest?.samples ?? null;

  const hasMq4Pct = latest?.mq4_trend_percent !== null && latest?.mq4_trend_percent !== undefined;
  const hasMq4Mv = !isRealMode && latest?.mq4_mv !== null && latest?.mq4_mv !== undefined;
  const hasMq135Pct =
    latest?.mq135_trend_percent !== null && latest?.mq135_trend_percent !== undefined;
  const hasMq135Mv = !isRealMode && latest?.mq135_mv !== null && latest?.mq135_mv !== undefined;

  const tMinCfg = latest?.esp32_temp_min ?? data?.config?.temp_alarm_min_c ?? 30;
  const tMaxCfg = latest?.esp32_temp_max ?? data?.config?.temp_alarm_max_c ?? 35;

  // Scale -10..60 C matching ESP32 dashboard band indicator
  const SCALE_LOW = -10;
  const SCALE_HIGH = 60;
  const pctOnScale = (val) =>
    Math.min(100, Math.max(0, ((Number(val) - SCALE_LOW) / (SCALE_HIGH - SCALE_LOW)) * 100));
  const bandLeftPct = pctOnScale(tMinCfg);
  const bandRightPct = 100 - pctOnScale(tMaxCfg);
  const tempInRange =
    hasTemp && !tempFault && Number(latest.reactor_temp) >= Number(tMinCfg) && Number(latest.reactor_temp) <= Number(tMaxCfg);
  const markerLeftPct = hasTemp && !tempFault ? pctOnScale(latest.reactor_temp) : null;

  let linkText = "Waiting for first reading";
  let realConnBadge = { label: "WAITING", cls: "led-warning" };
  if (isRealMode && deviceStatus) {
    const conn = deviceStatus.connection_status || deviceStatus.status;
    if (conn === "ONLINE" || deviceStatus.connected) {
      linkText = deviceStatus.last_successful_poll
        ? `ESP32 Online (${formatTime(deviceStatus.last_successful_poll)})`
        : "ESP32 Online";
      realConnBadge = { label: "ONLINE", cls: "led-normal" };
    } else if (conn === "OFFLINE") {
      linkText = deviceStatus.last_successful_poll
        ? `ESP32 Offline (last OK ${formatTime(deviceStatus.last_successful_poll)})`
        : "ESP32 Offline";
      realConnBadge = { label: "OFFLINE", cls: "led-error" };
    } else if (deviceStatus.status === "CONNECTING") {
      linkText = "Connecting";
      realConnBadge = { label: "CONNECTING", cls: "led-warning" };
    } else {
      linkText = "Waiting for first reading";
      realConnBadge = { label: "WAITING", cls: "led-warning" };
    }
  } else if (data?.has_messages) {
    linkText = data.offline
      ? `OFFLINE (${formatAge(data.last_message_age_s)})`
      : `ONLINE (${formatAge(data.last_message_age_s)})`;
  }

  const missingEst = (est?.missing_parameters || []).map((k) => PARAM_LABELS[k] || k);

  return (
    <>
      {/* Unified 4-column telemetry strip */}
      <section className="telemetry-strip" aria-label="Current Sensor Readings">
        {/* 1. Reactor Temperature */}
        <article className="telemetry-cell">
          <div className="kpi-card-head">
            <div className="kpi-top">
              <div className="kpi-title-group">
                <span className="kpi-icon icon-rose" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0Z" />
                  </svg>
                </span>
                <h2>Reactor Temp</h2>
              </div>
              <span className="unit-tag">°C</span>
            </div>
            <div className={`kpi-value ${!hasTemp || tempFault ? "kpi-empty" : ""}`}>
              {tempFault
                ? "SENSOR FAULT"
                : hasTemp
                  ? `${Number(latest.reactor_temp).toFixed(2)} °C`
                  : "Unavailable"}
            </div>
          </div>
          <div className="kpi-card-body">
            <div className="temp-band-wrap" title={`Target range: ${tMinCfg}-${tMaxCfg} °C`}>
              <div className="temp-band-track">
                <div
                  className="temp-band-fill"
                  style={{ left: `${bandLeftPct}%`, right: `${bandRightPct}%` }}
                />
                {markerLeftPct !== null && (
                  <span
                    className={`temp-band-marker ${tempInRange ? "marker-ok" : "marker-out"}`}
                    style={{ left: `${markerLeftPct}%` }}
                  />
                )}
              </div>
              <div className="temp-band-labels">
                <span>{tMinCfg}°C</span>
                <span>{tMaxCfg}°C</span>
              </div>
            </div>
            {latest && (
              <div className="bits-list">
                <span className={`bit-chip ${tempFault ? "bit-err" : "bit-ok"}`}>
                  {tempFault ? "Temperature Invalid (Sensor Fault)" : "Temperature Valid"}
                </span>
                {sampleCount !== null && <span className="bit-chip">{sampleCount}-sample median</span>}
              </div>
            )}
            <div
              className={`kpi-meta-line ${
                trendTone === "up" ? "kpi-meta-up" : trendTone === "down" ? "kpi-meta-down" : ""
              }`}
            >
              Target {tMinCfg}-{tMaxCfg} °C · {trendText} · {rocText}
            </div>
          </div>
        </article>

        {/* 2. MQ-4 Methane Trend */}
        <article className="telemetry-cell">
          <div className="kpi-card-head">
            <div className="kpi-top">
              <div className="kpi-title-group">
                <span className="kpi-icon icon-emerald" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2c2.5 3.5 5 6.5 5 10a5 5 0 1 1-10 0c0-3.5 2.5-6.5 5-10Z" />
                  </svg>
                </span>
                <h2>MQ-4 Methane Trend</h2>
              </div>
              <span className="badge badge-rel">
                {isRealMode || hasMq4Pct ? "%" : "mV"}
              </span>
            </div>
            <div
              className={`kpi-value ${
                !hasMq4Pct && !hasMq4Mv && !warmingUp ? "kpi-empty" : ""
              }`}
            >
              {warmingUp
                ? "WARMING UP"
                : hasMq4Pct
                  ? `${Number(latest.mq4_trend_percent).toFixed(1)}%`
                  : hasMq4Mv
                    ? `${Number(latest.mq4_mv).toFixed(1)} mV`
                    : "Unavailable"}
            </div>
          </div>
          <div className="kpi-card-body">
            <div className="kpi-meta-line">
              {isRealMode || hasMq4Pct
                ? "Normalized trend · not calibrated CH₄"
                : "Relative trend · not % CH₄"}
              {latest?.mq4_volts !== null && latest?.mq4_volts !== undefined
                ? ` · Output ${Number(latest.mq4_volts).toFixed(2)} V${
                    Number(latest.mq4_volts) > 5 ? " (>5V)" : ""
                  }`
                : ""}
            </div>
            <div className="bits-list">
              {sampleCount !== null && <span className="bit-chip">{sampleCount}-sample median</span>}
              {warmingUp && <span className="badge badge-warn">Warming up</span>}
            </div>
          </div>
        </article>

        {/* 3. MQ-135 Gas Trend */}
        <article className="telemetry-cell">
          <div className="kpi-card-head">
            <div className="kpi-top">
              <div className="kpi-title-group">
                <span className="kpi-icon icon-sky" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
                  </svg>
                </span>
                <h2>MQ-135 Gas Trend</h2>
              </div>
              <span className="badge badge-rel">
                {isRealMode || hasMq135Pct ? "%" : "mV"}
              </span>
            </div>
            <div
              className={`kpi-value ${
                !hasMq135Pct && !hasMq135Mv && !warmingUp ? "kpi-empty" : ""
              }`}
            >
              {warmingUp
                ? "WARMING UP"
                : hasMq135Pct
                  ? `${Number(latest.mq135_trend_percent).toFixed(1)}%`
                  : hasMq135Mv
                    ? `${Number(latest.mq135_mv).toFixed(1)} mV`
                    : "Unavailable"}
            </div>
          </div>
          <div className="kpi-card-body">
            <div className="kpi-meta-line">
              {isRealMode || hasMq135Pct
                ? "Normalized trend · not H₂S ppm"
                : "Relative trend · not H₂S ppm"}
              {latest?.mq135_volts !== null && latest?.mq135_volts !== undefined
                ? ` · Output ${Number(latest.mq135_volts).toFixed(2)} V${
                    Number(latest.mq135_volts) > 5 ? " (>5V)" : ""
                  }`
                : ""}
            </div>
            <div className="bits-list">
              {sampleCount !== null && <span className="bit-chip">{sampleCount}-sample median</span>}
              {warmingUp && <span className="badge badge-warn">Warming up</span>}
            </div>
          </div>
        </article>

        {/* 4. ESP32 Device Status */}
        <article className="telemetry-cell">
          <div className="kpi-card-head">
            <div className="kpi-top">
              <div className="kpi-title-group">
                <span className="kpi-icon icon-indigo" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="4" y="4" width="16" height="16" rx="2" />
                    <rect x="9" y="9" width="6" height="6" />
                  </svg>
                </span>
                <h2>Device Link</h2>
              </div>
              {isRealMode ? (
                <span className={`led-badge ${realConnBadge.cls}`}>{realConnBadge.label}</span>
              ) : (
                <span className={ledClass}>{ledState}</span>
              )}
            </div>
            <div className={`kpi-value-sm ${!data?.has_messages && !deviceStatus?.connected ? "kpi-empty" : ""}`}>
              {linkText}
            </div>
          </div>
          <div className="kpi-card-body">
            <div className="kpi-meta-line">
              <strong>{data?.device_id || deviceStatus?.device_id || "DIG-01"}</strong> ·{" "}
              {isRealMode
                ? deviceStatus?.last_successful_poll
                  ? `Last OK: ${formatTime(deviceStatus.last_successful_poll)}`
                  : latest
                    ? `Stored: ${formatTime(latest.effective_ts)}`
                    : "No readings yet"
                : latest
                  ? formatTime(latest.effective_ts)
                  : "No readings yet"}
            </div>
            {isRealMode && deviceStatus && (
              <div className="kpi-meta-line" title={deviceStatus.last_error || ""}>
                Poll interval: <strong>{deviceStatus.poll_interval_seconds}s</strong>
                {deviceStatus.polling_enabled ? "" : " (paused)"}
              </div>
            )}
            <div className="bits-list">
              {isRealMode ? (
                <>
                  {latest && (
                    <span className={`bit-chip ${tempFault ? "bit-err" : "bit-ok"}`}>
                      {tempFault ? "Sensor Fault" : "DS18B20 OK"}
                    </span>
                  )}
                  {sampleCount !== null && <span className="bit-chip">{sampleCount}-sample median</span>}
                </>
              ) : data?.decoded_status?.length > 0 ? (
                data.decoded_status.map((b) => (
                  <span key={b.bit} className="bit-chip" title={b.description}>
                    {b.name}
                  </span>
                ))
              ) : latest ? (
                <span className="bit-chip bit-ok">Sensors OK</span>
              ) : null}
            </div>
          </div>
        </article>
      </section>

      {/* Unified 2-column process summary strip */}
      <section className="process-strip" aria-label="Digester Stage and Gas Volume">
        <article className="process-cell">
          <div className="kpi-top">
            <div className="kpi-title-group">
              <span className="kpi-icon icon-amber" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
              </span>
              <h2>Stage &amp; Feeding</h2>
            </div>
            <span className="unit-tag">Process Log</span>
          </div>
          <div className={`kpi-value-sm ${!ret?.available ? "kpi-empty" : ""}`}>
            {ret?.available ? `${ret.days_remaining} days left` : "Not started"}
          </div>
          <div className="kpi-meta-line">
            {ret?.available
              ? `${ret.stage_name} (${ret.elapsed_days}/${ret.stage_duration_days} d)`
              : "No seeding event logged"}
            {" · "}
            {feed?.available
              ? `Last feed ${feed.days}d ago`
              : "No feeding logged"}
          </div>
          {isAdmin && !ret?.available && onNavigate && (
            <button
              type="button"
              className="link-action"
              onClick={() => onNavigate("operations")}
            >
              Log seeding event →
            </button>
          )}
        </article>

        <article className="process-cell">
          <div className="kpi-top">
            <div className="kpi-title-group">
              <span className="kpi-icon icon-violet" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 20V10" />
                  <path d="M18 20V4" />
                  <path d="M6 20v-4" />
                </svg>
              </span>
              <h2>Gas Volume</h2>
            </div>
            <span className="badge badge-est">ESTIMATE / MANUAL</span>
          </div>
          <div className={`kpi-value-sm ${!est?.available ? "kpi-empty" : ""}`}>
            {est?.available ? `${est.daily_l_per_day} L/day (est.)` : "Estimate unavailable"}
          </div>
          <div className="kpi-meta-line" title={missingEst.length > 0 ? `Needs: ${missingEst.join(", ")}` : ""}>
            {est?.available
              ? est.formula_version
              : missingEst.length > 0
                ? "Needs feed & yield inputs"
                : "Manual log only"}
            {" · "}
            <span className="manual-highlight">
              {mg ? `Manual bag: ${mg.value} ${mg.unit}` : "Manual bag: None"}
            </span>
          </div>
          {isAdmin && (!est?.available || !mg) && onNavigate && (
            <button
              type="button"
              className="link-action"
              onClick={() => onNavigate("operations")}
            >
              Enter gas / formula data →
            </button>
          )}
        </article>
      </section>
    </>
  );
}
