import { isArabic, translate } from "./i18n.js";

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

export function money(value) {
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat(isArabic() ? "ar-EG-u-nu-arab" : "en-US", { style: "currency", currency: "USD" }).format(amount)
    : "—";
}

export function dateTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat(isArabic() ? "ar-EG-u-nu-arab" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function initials(name) {
  return String(name ?? "?").trim().split(/\s+/).slice(0, 2).map(part => part[0] ?? "").join("").toUpperCase() || "?";
}

export function fieldErrorMessage(payload) {
  if (!payload) return "";
  if (typeof payload === "string") return payload.trim().slice(0, 350);
  if (typeof payload.error === "string") return payload.error;
  const fields = Object.entries(payload).filter(([, value]) => typeof value === "string");
  if (fields.length) return fields.map(([field, message]) => `${field}: ${message}`).join(" · ");
  return "";
}

export function showToast(message, type = "success") {
  const region = document.querySelector("#toast-region");
  if (!region) return;
  const toast = document.createElement("div");
  toast.className = `toast${type === "error" ? " toast-error" : ""}`;
  toast.textContent = translate(message);
  region.append(toast);
  window.setTimeout(() => toast.remove(), 4400);
}

export function emptyState(title, message, action = "") {
  return `<div class="empty-state"><div class="empty-mark" aria-hidden="true">✳</div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(message)}</p>${action}</div>`;
}

export function loadingState(message = "Loading…") {
  return `<div class="loading-state"><span class="spinner" aria-hidden="true"></span><span>${escapeHtml(translate(message))}</span></div>`;
}

export function errorState(message, retryAction = "retry-page") {
  return `<div class="error-state"><div class="empty-mark" aria-hidden="true">!</div><h2>${escapeHtml(translate("We couldn't load this"))}</h2><p>${escapeHtml(translate(message))}</p><button class="button button-outline" type="button" data-action="${retryAction}">${escapeHtml(translate("Try again"))}</button></div>`;
}

export function showDialog(markup) {
  const dialog = document.querySelector("#dialog");
  document.querySelector("#dialog-content").innerHTML = markup;
  if (!dialog.open) dialog.showModal();
}

export function closeDialog() {
  const dialog = document.querySelector("#dialog");
  if (dialog.open) dialog.close();
}

export function safeExternalUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
