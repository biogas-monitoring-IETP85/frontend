import { PARAM_LABELS, formatAge, formatTime } from "../utils/format";

export default function KpiGrid({ data, onNavigate, isAdmin = false }) {
  const latest = data?.latest_reading || null;
  const trend6h = data?.temp_trend_6h;
  const roc1h = data?.temp_rate_of_change_1h;
  const ret = data?.retention_countdown;
  const feed = data?.days_since_feeding;
  const est = data?.daily_gas_estimate;
  const mg = data?.manual_gas_bag;

  let trendText = data?.has_messages
    ? `6h trend: ${(trend6h && trend6h.reason) || "Needs 6 hours of data"}`
    : "6h trend: Waiting for readings";
  let trendTone = "neutral";
  if (trend6h?.available) {
    const s = trend6h.slope_c_per_hour;
    const arrow = s > 0.05 ? "↑" : s < -0.05 ? "↓" : "→";
    trendTone = s > 0.05 ? "up" : s < -0.05 ? "down" : "neutral";
    trendText = `6h trend: ${arrow} ${s >= 0 ? "+" : ""}${s} °C/h (${trend6h.direction})`;
  }

  let rocText = data?.has_messages
    ? `1h change: ${(roc1h && roc1h.reason) || "Needs 1 hour of data"}`
    : "1h change: Waiting for readings";
  if (roc1h?.available) {
    const r = roc1h.rate_c_per_hour;
    rocText = `1h change: ${r >= 0 ? "+" : ""}${r} °C/h`;
  }

  const ledState = data?.led_state || "WARNING";
  const ledClass = `led-badge led-${String(ledState).toLowerCase()}`;

  let linkText = "Awaiting Device";
  if (data?.has_messages) {
    linkText = data.offline
      ? `OFFLINE (${formatAge(data.last_message_age_s)})`
      : `ONLINE (${formatAge(data.last_message_age_s)})`;
  }

  const missingEst = (est?.missing_parameters || []).map((k) => PARAM_LABELS[k] || k);
  const hasTemp = latest?.reactor_temp !== null && latest?.reactor_temp !== undefined;
  const hasMq4 = latest?.mq4_mv !== null && latest?.mq4_mv !== undefined;
  const hasMq135 = latest?.mq135_mv !== null && latest?.mq135_mv !== undefined;

  return (
    <section className="kpi-grid" aria-label="Current Process Readings">
      {/* 1. Reactor Temperature */}
      <article className="card kpi-card card-accent-rose">
        <div className="kpi-top">
          <div className="kpi-title-group">
            <span className="kpi-icon icon-rose" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0Z" />
              </svg>
            </span>
            <h2>Reactor Temperature</h2>
          </div>
          <span className="unit-tag">°C · DS18B20</span>
        </div>
        <div className={`kpi-value ${!hasTemp ? "kpi-empty" : ""}`}>
          {hasTemp ? `${Number(latest.reactor_temp).toFixed(2)} °C` : "NO DATA"}
        </div>
        <div className="kpi-metrics-stack">
          <div className={`kpi-trend kpi-trend-${trendTone}`}>{trendText}</div>
          <div className="kpi-trend">{rocText}</div>
        </div>
      </article>

      {/* 2. MQ-4 Methane Relative Trend */}
      <article className="card kpi-card card-accent-emerald">
        <div className="kpi-top">
          <div className="kpi-title-group">
            <span className="kpi-icon icon-emerald" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2c2.5 3.5 5 6.5 5 10a5 5 0 1 1-10 0c0-3.5 2.5-6.5 5-10Z" />
              </svg>
            </span>
            <h2>MQ-4 Signal</h2>
          </div>
          <span className="badge badge-rel">RELATIVE TREND</span>
        </div>
        <div className={`kpi-value ${!hasMq4 && !data?.gas_warming_up ? "kpi-empty" : ""}`}>
          {data?.gas_warming_up
            ? "WARMING UP"
            : hasMq4
              ? `${Number(latest.mq4_mv).toFixed(1)} mV`
              : "NO DATA"}
        </div>
        <div className="kpi-sub">Methane-related trend (relative mV, not % CH₄)</div>
        {data?.gas_warming_up && (
          <div className="kpi-sub">
            <span className="badge badge-warn">Sensor warming up</span>
          </div>
        )}
      </article>

      {/* 3. MQ-135 H2S-Related Relative Trend */}
      <article className="card kpi-card card-accent-sky">
        <div className="kpi-top">
          <div className="kpi-title-group">
            <span className="kpi-icon icon-sky" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" />
              </svg>
            </span>
            <h2>MQ-135 (Post-Scrubber)</h2>
          </div>
          <span className="badge badge-rel">RELATIVE TREND</span>
        </div>
        <div className={`kpi-value ${!hasMq135 && !data?.gas_warming_up ? "kpi-empty" : ""}`}>
          {data?.gas_warming_up
            ? "WARMING UP"
            : hasMq135
              ? `${Number(latest.mq135_mv).toFixed(1)} mV`
              : "NO DATA"}
        </div>
        <div className="kpi-sub">H₂S-related trend (relative mV, not ppm)</div>
        {data?.gas_warming_up && (
          <div className="kpi-sub">
            <span className="badge badge-warn">Sensor warming up</span>
          </div>
        )}
      </article>

      {/* 4. Device Health & LED State */}
      <article className="card kpi-card card-accent-indigo">
        <div className="kpi-top">
          <div className="kpi-title-group">
            <span className="kpi-icon icon-indigo" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="4" y="4" width="16" height="16" rx="2" />
                <rect x="9" y="9" width="6" height="6" />
              </svg>
            </span>
            <h2>Device Status</h2>
          </div>
          <span className={ledClass}>{ledState}</span>
        </div>
        <div className={`kpi-value-sm ${!data?.has_messages ? "kpi-empty" : ""}`}>
          {linkText}
        </div>
        <div className="kpi-sub" title={latest ? `UTC: ${latest.effective_ts}` : ""}>
          Device: <strong>{data?.device_id || "DIG-01"}</strong> ·{" "}
          {latest
            ? `${formatTime(latest.effective_ts)} (${latest.ts_source})`
            : "Waiting for first reading"}
        </div>
        <div className="bits-list">
          {data?.decoded_status?.length > 0 ? (
            data.decoded_status.map((b) => (
              <span key={b.bit} className="bit-chip" title={b.description}>
                {b.name}
              </span>
            ))
          ) : latest ? (
            <span className="bit-chip bit-ok">All Sensors OK</span>
          ) : null}
        </div>
      </article>

      {/* 5. Retention & Feeding */}
      <article className="card kpi-card card-accent-amber">
        <div className="kpi-top">
          <div className="kpi-title-group">
            <span className="kpi-icon icon-amber" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            </span>
            <h2>Digester Stage &amp; Feeding</h2>
          </div>
          <span className="unit-tag">Process Log</span>
        </div>
        <div className={`kpi-value-sm ${!ret?.available ? "kpi-empty" : ""}`}>
          {ret?.available ? `${ret.days_remaining} days remaining` : "Not started"}
        </div>
        <div className="kpi-sub">
          {ret?.available
            ? `Stage: ${ret.stage_name} (${ret.elapsed_days} / ${ret.stage_duration_days} d)`
            : "Record a seeding event to start the countdown."}
        </div>
        <div className="kpi-sub">
          {feed?.available
            ? `Last feeding: ${feed.days} d ago (${feed.event_type})`
            : "Last feeding: None recorded"}
        </div>
        {isAdmin && !ret?.available && onNavigate && (
          <button
            type="button"
            className="link-action"
            onClick={() => onNavigate("operations")}
          >
            Record seeding event →
          </button>
        )}
      </article>

      {/* 6. Gas Estimate vs Manual Gas Bag */}
      <article className="card kpi-card card-accent-violet">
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
          {est?.available ? `ESTIMATE: ${est.daily_l_per_day} L/day` : "ESTIMATE: Unavailable"}
        </div>
        <div className="kpi-sub">
          {est?.available
            ? est.formula_version
            : missingEst.length > 0
              ? `Needs: ${missingEst.join(", ")}`
              : ""}
        </div>
        <div className="kpi-sub manual-highlight">
          {mg
            ? `MANUAL gas bag: ${mg.value} ${mg.unit} (${formatTime(mg.recorded_at)} · ${mg.operator})`
            : "MANUAL gas bag: None recorded"}
        </div>
        {isAdmin && (!est?.available || !mg) && onNavigate && (
          <button
            type="button"
            className="link-action"
            onClick={() => onNavigate("operations")}
          >
            Enter gas or formula inputs →
          </button>
        )}
      </article>
    </section>
  );
}
