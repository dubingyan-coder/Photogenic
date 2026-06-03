import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiClientError, apiGet, apiPost } from "../lib/api-client";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("api-client", () => {
  it("unwraps successful unified responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ data: { ok: true }, error: null }), { status: 200 }),
    );

    await expect(apiGet<{ ok: boolean }>("/health")).resolves.toEqual({ ok: true });
  });

  it("throws ApiClientError for unified error responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({ data: null, error: { code: "validation_error", message: "参数错误" } }),
        { status: 422 },
      ),
    );

    await expect(apiPost("/plans/generate", {})).rejects.toBeInstanceOf(ApiClientError);
  });
});
