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
