import { API_BASE_URL, REQUEST_TIMEOUT_MS } from "./config.js";
import { fieldErrorMessage } from "./utils.js";

let authHandlers = {
  getToken: () => null,
  refresh: async () => false,
  onUnauthorized: () => {}
};

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

export function setAuthHandlers(handlers) {
  authHandlers = { ...authHandlers, ...handlers };
}

function apiUrl(path, query) {
  const base = API_BASE_URL.replace(/\/+$/, "");
  const url = new URL(`${base}/${String(path).replace(/^\/+/, "")}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
    }
  }
  return url;
}

async function decodeResponse(response) {
  if (response.status === 204 || response.status === 205) return null;
  const text = await response.text();
  if (!text.trim()) return null;
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("json")) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return text;
}

function messageFor(response, payload) {
  const specific = fieldErrorMessage(payload);
  if (specific) return specific;
  const messages = {
    400: "The information wasn't accepted. Check the form and try again.",
    401: "Authentication failed or your session has expired. Check your credentials or sign in again.",
    403: "You don't have permission to do that.",
    404: "That item could not be found.",
    409: "This change conflicts with existing data.",
    429: "Too many requests. Please wait a moment and try again."
  };
  if (messages[response.status]) return messages[response.status];
  if (response.status >= 500) return "The store encountered a server error. Please try again.";
  return `Request failed (${response.status} ${response.statusText || "error"}).`;
}

async function send(path, options = {}) {
  const {
    method = "GET",
    body,
    query,
    skipAuthRefresh = false,
    attachToken = true
  } = options;
  const headers = new Headers(options.headers ?? {});
  headers.set("Accept", "application/json");
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (attachToken && authHandlers.getToken()) {
    headers.set("Authorization", `Bearer ${authHandlers.getToken()}`);
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(apiUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "include",
      signal: controller.signal
    });
  } catch (error) {
    if (error.name === "AbortError") throw new ApiError("The request timed out. Please try again.");
    throw new ApiError("Can't reach the store API. Check the backend connection and CORS settings.");
  } finally {
    window.clearTimeout(timeout);
  }

  const payload = await decodeResponse(response);
  if (response.ok) return payload;

  const originalError = new ApiError(messageFor(response, payload), response.status, payload);
  if (response.status === 401 && !skipAuthRefresh && attachToken) {
    try {
      const refreshed = await authHandlers.refresh();
      if (refreshed) return send(path, { ...options, skipAuthRefresh: true });
    } catch {
      // Retain the original authorization error for the caller.
    }
    authHandlers.onUnauthorized();
  }
  throw originalError;
}

export const api = {
  get: (path, query) => send(path, { method: "GET", query }),
  post: (path, body, options = {}) => send(path, { ...options, method: "POST", body }),
  put: (path, body) => send(path, { method: "PUT", body }),
  delete: path => send(path, { method: "DELETE" }),
  rawPost: (path, body) => send(path, { method: "POST", body, skipAuthRefresh: true, attachToken: false })
};
