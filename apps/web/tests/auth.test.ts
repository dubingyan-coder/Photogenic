import { beforeEach, describe, expect, it, vi } from "vitest";

import { clearSession, readSession, requestVerificationCode, saveSession } from "../lib/auth";

beforeEach(() => {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
    },
  });
  vi.restoreAllMocks();
});

describe("auth", () => {
  it("persists and clears user session", () => {
    saveSession({
      user_id: "user-1",
      channel: "email",
      account: "user@example.com",
      token: "access-token",
      refresh_token: "refresh-token",
      expires_in_seconds: 3600,
    });

    expect(readSession()?.account).toBe("user@example.com");
    clearSession();
    expect(readSession()).toBeNull();
  });

  it("requests verification code through API client", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            channel: "phone",
            account: "13800000000",
            expires_in_seconds: 300,
            retry_after_seconds: 60,
            mock_code: "123456",
          },
          error: null,
        }),
        { status: 200 },
      ),
    );

    await expect(requestVerificationCode("phone", "13800000000")).resolves.toMatchObject({
      mock_code: "123456",
    });
  });
});
