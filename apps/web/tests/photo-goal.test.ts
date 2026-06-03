import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearPhotoGoalContext,
  getCurrentPhotoGoalContextId,
  getPhotoGoalPresets,
  readPhotoGoalFromLocal,
  savePhotoGoalToLocal,
  saveSessionPhotoGoal,
} from "../lib/photo-goal";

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

describe("photo goal", () => {
  it("keeps a stable context and local session", () => {
    const first = getCurrentPhotoGoalContextId();
    const second = getCurrentPhotoGoalContextId();
    expect(second).toBe(first);

    savePhotoGoalToLocal({
      contextId: first,
      goal: { presets: ["slim"], customText: "自然街拍" },
    });
    expect(readPhotoGoalFromLocal(first)?.goal.customText).toBe("自然街拍");

    clearPhotoGoalContext();
    expect(readPhotoGoalFromLocal(first)).toBeNull();
    expect(getCurrentPhotoGoalContextId()).toBe(first);
  });

  it("reads presets and saves selected goal through API", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              presets: [{ id: "slim", label: "显瘦", description: "通过线条和构图更轻盈" }],
            },
            error: null,
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              context_id: "context-1",
              goal: { presets: ["slim"], custom_text: "自然一点" },
            },
            error: null,
          }),
          { status: 200 },
        ),
      );

    await expect(getPhotoGoalPresets("token")).resolves.toEqual([
      { id: "slim", label: "显瘦", description: "通过线条和构图更轻盈" },
    ]);
    await expect(
      saveSessionPhotoGoal("token", {
        contextId: "context-1",
        presets: ["slim"],
        customText: "自然一点",
      }),
    ).resolves.toMatchObject({
      contextId: "context-1",
      goal: { presets: ["slim"], customText: "自然一点" },
    });
  });
});
