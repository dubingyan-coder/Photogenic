import { readLocalJson, removeLocalValue, writeLocalJson } from "./local-storage";

const ERROR_REPORTS_KEY = "photogenic.monitoring.errors";
const MAX_ERROR_REPORTS = 50;
const MAX_TEXT_LENGTH = 600;

export type ErrorSeverity = "error" | "warning";

export type ErrorReport = {
  id: string;
  severity: ErrorSeverity;
  message: string;
  stack?: string;
  source: string;
  page: string;
  userAgent?: string;
  occurredAt: string;
};

function truncate(value: string, maxLength = MAX_TEXT_LENGTH) {
  return value.length > maxLength ? `${value.slice(0, maxLength)}...` : value;
}

function getPage() {
  if (typeof window === "undefined") return "server";
  return `${window.location.pathname}${window.location.search}`;
}

function getUserAgent() {
  if (typeof window === "undefined") return undefined;
  return window.navigator.userAgent;
}

function messageFromUnknown(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error === null || error === undefined) return "未知错误";
  return JSON.stringify(error);
}

function stackFromUnknown(error: unknown) {
  if (error instanceof Error && error.stack) return truncate(error.stack);
  return undefined;
}

export function getStoredErrorReports() {
  return readLocalJson<ErrorReport[]>(ERROR_REPORTS_KEY, []);
}

export function clearStoredErrorReports() {
  removeLocalValue(ERROR_REPORTS_KEY);
}

export function reportClientError(
  error: unknown,
  options: {
    severity?: ErrorSeverity;
    source?: string;
  } = {},
) {
  const reports = getStoredErrorReports();
  const report: ErrorReport = {
    id: crypto.randomUUID(),
    severity: options.severity ?? "error",
    message: truncate(messageFromUnknown(error)),
    stack: stackFromUnknown(error),
    source: options.source ?? "client",
    page: getPage(),
    userAgent: getUserAgent(),
    occurredAt: new Date().toISOString(),
  };
  writeLocalJson(ERROR_REPORTS_KEY, [...reports, report].slice(-MAX_ERROR_REPORTS));
  return report;
}

export function registerWindowErrorMonitoring() {
  if (typeof window === "undefined") return () => undefined;

  function handleError(event: ErrorEvent) {
    reportClientError(event.error ?? event.message, { source: "window.error" });
  }

  function handleUnhandledRejection(event: PromiseRejectionEvent) {
    reportClientError(event.reason, { source: "unhandledrejection" });
  }

  window.addEventListener("error", handleError);
  window.addEventListener("unhandledrejection", handleUnhandledRejection);

  return () => {
    window.removeEventListener("error", handleError);
    window.removeEventListener("unhandledrejection", handleUnhandledRejection);
  };
}
