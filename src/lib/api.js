const RAW_API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000/api";
const RAW_MEDIA_BASE =
  process.env.NEXT_PUBLIC_MEDIA_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") ||
  "http://127.0.0.1:8000";

const API_BASE = RAW_API_BASE.replace(/\/+$/, "");
const MEDIA_BASE = RAW_MEDIA_BASE.replace(/\/+$/, "");
const DEFAULT_TIMEOUT_MS = 20000;

export function resolveMediaUrl(path) {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${MEDIA_BASE}${path.startsWith("/") ? "" : "/"}${path}`;
}

export function getAuthToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("staff_token");
}

export function setStaffSession(token, user) {
  localStorage.setItem("staff_token", token);
  localStorage.setItem("staff_user", JSON.stringify(user));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("staff-session-updated"));
  }
}

export function getStaffUser() {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("staff_user");
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearStaffSession() {
  localStorage.removeItem("staff_token");
  localStorage.removeItem("staff_user");
}

export function getDefaultRouteForUser(user) {
  if (!user) return "/login";
  if (user.role === "RESTAURANT_ADMIN") return "/counter";

  const perms = user.permissions || {};
  if (perms.can_handle_counter) return "/counter";
  if (perms.can_toggle_stock) return "/kitchen";
  if (perms.can_view_analytics) return "/analytics";
  if (perms.can_manage_menu) return "/manage/menu";
  if (perms.can_manage_tables) return "/manage/tables";
  if (perms.can_manage_staff) return "/manage/staff";

  return "/counter";
}

function extractErrorMessage(data) {
  if (!data) return "Something went wrong.";
  if (typeof data === "string") return data;
  if (data.detail) return String(data.detail);
  if (typeof data === "object") {
    const parts = Object.entries(data).flatMap(([key, val]) => {
      if (Array.isArray(val)) return val.map((v) => `${key}: ${typeof v === "object" ? JSON.stringify(v) : v}`);
      if (typeof val === "object" && val !== null) return [`${key}: ${JSON.stringify(val)}`];
      return [`${val}`];
    });
    return parts.join(" ");
  }
  return "Something went wrong.";
}

export async function apiFetch(endpoint, options = {}) {
  const { auth = false, body, headers = {}, timeoutMs = DEFAULT_TIMEOUT_MS, signal, ...rest } = options;

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const finalHeaders = {
    ...(!isFormData && body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...headers,
  };

  if (auth) {
    const token = getAuthToken();
    if (token) {
      finalHeaders["Authorization"] = `Token ${token}`;
    }
  }

  const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let onExternalAbort = null;
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      controller.abort();
    } else {
      onExternalAbort = () => controller.abort();
      signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${normalizedEndpoint}`, {
      ...rest,
      headers: finalHeaders,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      cache: "no-store",
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error("Request timed out. Please check your connection and try again.");
    }
    throw new Error("Network error. Please check your internet connection and try again.");
  } finally {
    clearTimeout(timeoutId);
    if (signal && onExternalAbort) {
      signal.removeEventListener("abort", onExternalAbort);
    }
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const isSessionExpired =
      response.status === 401 ||
      (response.status === 403 && normalizedEndpoint.startsWith("/staff/me"));

    if (
      isSessionExpired &&
      !normalizedEndpoint.startsWith("/auth/login") &&
      typeof window !== "undefined"
    ) {
      clearStaffSession();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    const error = new Error(extractErrorMessage(data) || "Request failed");
    error.status = response.status;
    error.code = data?.code || null;
    error.data = data;
    throw error;
  }

  return data;
}