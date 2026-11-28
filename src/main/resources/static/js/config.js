// API controllers are mapped at the root (no /api prefix). Port 3000 is the
// documented standalone dev server; other origins use the same-origin API.
export const API_BASE_URL = window.location.port === "3000"
  ? "http://localhost:8080"
  : window.location.origin;
export const REQUEST_TIMEOUT_MS = 15000;
