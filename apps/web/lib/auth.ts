import { apiPost } from "./api-client";
import { readLocalJson, removeLocalValue, writeLocalJson } from "./local-storage";

const SESSION_KEY = "photogenic.auth.session";

export type LoginChannel = "phone" | "email";

export type VerificationCodeResponse = {
  channel: LoginChannel;
  account: string;
  expires_in_seconds: number;
  retry_after_seconds: number;
  mock_code: string;
};

export type UserSession = {
  user_id: string;
  channel: LoginChannel;
  account: string;
  token: string;
  refresh_token: string;
  expires_in_seconds: number;
};

export function requestVerificationCode(channel: LoginChannel, account: string) {
  return apiPost<VerificationCodeResponse>("/auth/code", { channel, account });
}

export function verifyLoginCode(channel: LoginChannel, account: string, code: string) {
  return apiPost<UserSession>("/auth/verify", { channel, account, code });
}

export function refreshSession(refreshToken: string) {
  return apiPost<UserSession>("/auth/refresh", { refresh_token: refreshToken });
}

export function logoutSession(refreshToken: string) {
  return apiPost<{ ok: boolean }>("/auth/logout", { refresh_token: refreshToken });
}

export function saveSession(session: UserSession) {
  writeLocalJson(SESSION_KEY, session);
}

export function readSession() {
  return readLocalJson<UserSession | null>(SESSION_KEY, null);
}

export function clearSession() {
  removeLocalValue(SESSION_KEY);
}
