export const PARAM_LABELS = {
  feed_mass_kg: "Feed mass",
  volatile_solids_fraction: "Volatile solids (f_VS)",
  specific_gas_yield_l_per_kg_vs: "Gas yield (Y)",
  retention_time_days: "Retention time (RT)",
};

export function formatTime(isoStr) {
  if (!isoStr) return "-";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatAge(seconds) {
  if (seconds === null || seconds === undefined) return "";
  if (seconds < 60) return `${seconds}s ago`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m ago`;
}

export const ALERT_META = {
  controller_offline: {
    title: "ESP32 Unreachable",
    summary: "The server could not connect to the ESP32 over Wi-Fi.",
    hint: "Check that the ESP32 is powered on, on the same Wi-Fi, and matches the configured IP.",
  },
  sensor_disconnected: {
    title: "Temperature Sensor Fault",
    summary: "The DS18B20 probe returned 3 consecutive invalid or missing readings.",
    hint: "Inspect the DS18B20 wiring and pull-up resistor.",
  },
  temp_out_of_range: {
    title: "Temperature Out of Range",
    summary: "Reactor temperature stayed outside the configured target range for 3 consecutive readings.",
    hint: "Check digester heating or insulation and verify on site.",
  },
  invalid_data: {
    title: "Invalid Device Data",
    summary: "3 or more malformed or out-of-range payloads were rejected in the last hour.",
    hint: "Review Rejected Messages below or verify the ESP32 output.",
  },
  internet_lost: {
    title: "No External Internet",
    summary: "This computer lost external internet (local ESP32 monitoring still works).",
    hint: "Check the host internet connection if needed.",
  },
  delayed_onset: {
    title: "Low Temp / Delayed Onset Risk",
    summary: "Reactor temperature stayed below 25 °C for 3 consecutive readings.",
    hint: "Move digester to a warmer indoor spot or insulate the HDPE vessel.",
  },
  temp_rate_of_change: {
    title: "Rapid Temperature Shift",
    summary: "Reactor temperature changed faster than the configured hourly rate limit.",
    hint: "Check insulation, ambient draft, or recent slurry feeding.",
  },
  gas_sensor_saturated: {
    title: "Gas Sensor Input Saturated (> 5 V)",
    summary: "Analog gas module reading stayed above 5.0 V full scale (pinned at 100%).",
    hint: "Check the 10k/10k voltage divider wiring, 5V supply, and 48h MQ-4 heater preheat.",
  },
  failed_startup: {
    title: "Day 20 Start-Up Check Triggered",
    summary: "Day 20+ reached with no measurable gas bag volume or MQ-4 trend rise.",
    hint: "Inspect seals for leaks, check slurry pH (6.5-7.5), and verify temperature.",
  },
};

export function describeAlert(alertType) {
  return (
    ALERT_META[alertType] || {
      title: String(alertType || "System Alert").replaceAll("_", " "),
      summary: "",
      hint: "",
    }
  );
}
