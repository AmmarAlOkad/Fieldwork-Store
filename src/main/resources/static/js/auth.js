import { api, setAuthHandlers } from "./api.js";

let accessToken = null;
let currentUser = null;
let refreshInFlight = null;

function tokenRole(token) {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, "=")));
    return claims.role ?? null;
  } catch {
    return null;
  }
}

async function refreshAccessToken() {
  if (localStorage.getItem("fieldwork.signedOut") === "true") return false;
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const response = await api.rawPost("auth/refresh", {});
      if (!response?.token) throw new Error("The refresh response did not contain an access token.");
      accessToken = response.token;
      return true;
    } catch (error) {
      accessToken = null;
      currentUser = null;
      if (error.status !== 400 && error.status !== 401 && error.status !== 403) throw error;
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

setAuthHandlers({
  getToken: () => accessToken,
  refresh: refreshAccessToken,
  onUnauthorized: () => {
    accessToken = null;
    currentUser = null;
    window.dispatchEvent(new CustomEvent("store:auth-changed"));
  }
});

export async function initializeAuth() {
  const refreshed = await refreshAccessToken();
  if (!refreshed) return null;
  try {
    currentUser = await api.get("auth/me");
    return currentUser;
  } catch (error) {
    if (error.status === 401 || error.status === 404) {
      accessToken = null;
      currentUser = null;
      return null;
    }
    throw error;
  }
}

export async function login(email, password) {
  const response = await api.rawPost("auth/login", { email, password });
  if (!response?.token) throw new Error("The login response did not contain an access token.");
  localStorage.removeItem("fieldwork.signedOut");
  accessToken = response.token;
  try {
    currentUser = await api.get("auth/me");
  } catch (error) {
    accessToken = null;
    currentUser = null;
    throw error;
  }
  window.dispatchEvent(new CustomEvent("store:auth-changed"));
  return currentUser;
}

export async function register(name, email, password) {
  return api.post("users", { name, email, password });
}

export function logout() {
  localStorage.setItem("fieldwork.signedOut", "true");
  accessToken = null;
  currentUser = null;
  window.dispatchEvent(new CustomEvent("store:auth-changed"));
}

export function getCurrentUser() {
  return currentUser;
}

export function getCurrentRole() {
  return accessToken ? tokenRole(accessToken) : null;
}

export function isAuthenticated() {
  return Boolean(accessToken && currentUser);
}
