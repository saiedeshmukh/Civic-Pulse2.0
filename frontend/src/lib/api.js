const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

const TOKEN_KEY = "civic_pulse_token";

// Lightweight global in-flight API request tracker (zero extra libraries)
let inFlightCount = 0;
const activityListeners = new Set();

function notifyActivity() {
  activityListeners.forEach((fn) => {
    try {
      fn(inFlightCount);
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function subscribeApiActivity(listener) {
  activityListeners.add(listener);
  listener(inFlightCount);
  return () => activityListeners.delete(listener);
}

export function getStoredToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (typeof window === "undefined") return;
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(endpoint, options = {}) {
  const {
    method = "GET",
    body = undefined,
    params = undefined,
    auth = true,
    isFormData = false
  } = options;

  let url = `${API_BASE}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;
  if (params && typeof params === "object") {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        qs.set(k, String(v));
      }
    });
    const str = qs.toString();
    if (str) url += `?${str}`;
  }

  const headers = {};
  if (!isFormData && body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  inFlightCount += 1;
  notifyActivity();

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 12000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      signal: controller.signal,
      body:
        body === undefined
          ? undefined
          : isFormData
          ? body
          : JSON.stringify(body)
    });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new ApiError(
        "Request timed out. Please check that the backend API is responding.",
        0
      );
    }
    throw new ApiError(
      "Unable to reach the server. Please verify the backend API is running.",
      0
    );
  } finally {
    clearTimeout(timeoutId);
    inFlightCount = Math.max(0, inFlightCount - 1);
    notifyActivity();
  }

  let payload = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    payload = await response.json();
  }

  if (response.status === 401 && auth && typeof unauthorizedHandler === "function") {
    unauthorizedHandler(payload?.message || "Session expired. Please log in again.");
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.message || `Request failed (${response.status})`,
      response.status,
      payload?.details || null
    );
  }

  return payload;
}

export const api = {
  get: (endpoint, opts) => apiRequest(endpoint, { ...opts, method: "GET" }),
  post: (endpoint, body, opts) => apiRequest(endpoint, { ...opts, method: "POST", body }),
  put: (endpoint, body, opts) => apiRequest(endpoint, { ...opts, method: "PUT", body }),
  patch: (endpoint, body, opts) => apiRequest(endpoint, { ...opts, method: "PATCH", body }),
  delete: (endpoint, opts) => apiRequest(endpoint, { ...opts, method: "DELETE" })
};
