const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type ApiErrorBody = {
  code: string;
  message: string;
  details?: unknown;
};

export type ApiResponse<T> = {
  data: T | null;
  error: ApiErrorBody | null;
  request_id?: string | null;
};

export class ApiClientError extends Error {
  code: string;
  status: number;
  details?: unknown;

  constructor(message: string, code: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  token?: string;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) {
    headers.set("content-type", "application/json");
  }
  if (options.token) {
    headers.set("authorization", `Bearer ${options.token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    body:
      options.body instanceof FormData ? options.body : JSON.stringify(options.body ?? undefined),
  });
  const payload = (await response.json()) as ApiResponse<T>;

  if (!response.ok || payload.error) {
    const error = payload.error ?? {
      code: "request_failed",
      message: `请求失败：${response.status}`,
    };
    throw new ApiClientError(error.message, error.code, response.status, error.details);
  }

  if (payload.data === null) {
    throw new ApiClientError("响应数据为空", "empty_response", response.status);
  }

  return payload.data;
}

export function apiGet<T>(path: string, token?: string): Promise<T> {
  return request<T>(path, { method: "GET", token });
}

export function apiPost<T>(path: string, body?: unknown, token?: string): Promise<T> {
  return request<T>(path, { method: "POST", body, token });
}

export function apiPut<T>(path: string, body?: unknown, token?: string): Promise<T> {
  return request<T>(path, { method: "PUT", body, token });
}

export function apiDelete<T>(path: string, token?: string): Promise<T> {
  return request<T>(path, { method: "DELETE", token });
}

export function uploadFile<T>(path: string, file: File, token?: string): Promise<T> {
  const formData = new FormData();
  formData.append("file", file);
  return request<T>(path, { method: "POST", body: formData, token });
}

export async function pollTask<T extends { status: string }>(
  path: string,
  options: { token?: string; intervalMs?: number; timeoutMs?: number } = {},
): Promise<T> {
  const intervalMs = options.intervalMs ?? 1000;
  const timeoutMs = options.timeoutMs ?? 30000;
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const task = await apiGet<T>(path, options.token);
    if (task.status === "succeeded" || task.status === "failed") {
      return task;
    }
    await new Promise((resolve) => window.setTimeout(resolve, intervalMs));
  }

  throw new ApiClientError("任务轮询超时", "task_timeout", 408);
}

export { API_BASE_URL };
