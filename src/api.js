const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/$/, "");
const IS_PROD = Boolean(import.meta.env.PROD);
const AUTH_TOKEN_KEY = "biogas_auth_token";

function resolveApiConfigError() {
  if (!IS_PROD) {
    return "";
  }
  // Empty VITE_API_BASE_URL uses same-origin relative /api/v1/... paths (e.g. FastAPI hosting dist/)
  if (!RAW_API_BASE) {
    return "";
  }
  return "";
}

export const API_CONFIG_ERROR = resolveApiConfigError();
export const API_BASE = API_CONFIG_ERROR ? "" : RAW_API_BASE;
export const DEFAULT_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS || 15000);

export function getAuthToken() {
  try {
    return window.sessionStorage.getItem(AUTH_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      window.sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export class ApiError extends Error {
  constructor(message, { kind = "http", status = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }
}

function buildHeaders(customHeaders = {}) {
  const headers = { ...customHeaders };
  const token = getAuthToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function performFetch(path, options = {}) {
  if (API_CONFIG_ERROR) {
    throw new ApiError(API_CONFIG_ERROR, { kind: "config" });
  }

  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal: externalSignal, headers, ...rest } = options;
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      throw new ApiError("Request cancelled", { kind: "abort" });
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const timerId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: buildHeaders(headers),
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw new ApiError(
        `Request timed out after ${Math.round(timeoutMs / 1000)}s. The backend server may be waking up (cold start) or temporarily unreachable.`,
        { kind: "timeout" }
      );
    }
    if (err?.name === "AbortError") {
      throw new ApiError("Request cancelled", { kind: "abort" });
    }
    if (err instanceof TypeError) {
      throw new ApiError(
        IS_PROD
          ? "Unable to reach the deployed backend API. The server may be waking up from sleep or blocked by CORS/network connectivity."
          : "Unable to reach the local backend API through the Vite proxy. Check that the local backend server is running.",
        { kind: "network" }
      );
    }
    throw new ApiError(err?.message || "Unexpected API error", { kind: "network" });
  } finally {
    clearTimeout(timerId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export async function apiJson(path, options = {}) {
  const res = await performFetch(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.detail || `HTTP ${res.status}`, {
      kind: "http",
      status: res.status,
    });
  }
  return data;
}

export async function apiDownloadCsv(path, fallbackFilename = "biogas_export.csv") {
  const res = await performFetch(path, { method: "GET" });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(data.detail || `HTTP ${res.status}`, {
      kind: "http",
      status: res.status,
    });
  }
  const blob = await res.blob();
  const disp = res.headers.get("Content-Disposition") || "";
  const match = disp.match(/filename="?([^"]+)"?/i);
  const filename = match ? match[1] : fallbackFilename;

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function getDeviceStatus(options = {}) {
  return apiJson("/api/v1/device/status", options);
}

export function triggerDevicePoll(options = {}) {
  return apiJson("/api/v1/device/poll", { method: "POST", ...options });
}

export function getDeviceConfig(options = {}) {
  return apiJson("/api/v1/device/config", options);
}

export function updateDeviceConfig(payload, options = {}) {
  return apiJson("/api/v1/device/config", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    body: JSON.stringify(payload),
    ...options,
  });
}

export function loadSimulatedDemo(scenario = "normal", count = 36, options = {}) {
  return apiJson("/api/v1/demo/simulated", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    body: JSON.stringify({ scenario, count, replace: true }),
    ...options,
  });
}

export function loadReplayDemo(options = {}) {
  return apiJson("/api/v1/demo/replay", {
    method: "POST",
    ...options,
  });
}

export function clearDemoData(dataSource, options = {}) {
  return apiJson(`/api/v1/demo/${encodeURIComponent(dataSource)}`, {
    method: "DELETE",
    ...options,
  });
}
