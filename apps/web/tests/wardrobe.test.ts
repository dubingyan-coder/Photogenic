import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearWardrobeContext,
  getCurrentWardrobeContextId,
  getWardrobeCatalog,
  readSessionWardrobeFromLocal,
  saveSessionWardrobe,
  saveSessionWardrobeToLocal,
} from "../lib/wardrobe";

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

describe("wardrobe", () => {
  it("keeps a stable local context id and clears it", () => {
    const first = getCurrentWardrobeContextId();
    const second = getCurrentWardrobeContextId();

    expect(second).toBe(first);
    clearWardrobeContext();
    expect(getCurrentWardrobeContextId()).not.toBe(first);
  });

  it("persists session wardrobe locally", () => {
    saveSessionWardrobeToLocal({
      contextId: "context-1",
      items: [{ id: "item-1", category: "top", name: "白衬衫", color: "白色", isCustom: false }],
      skipped: false,
    });

    expect(readSessionWardrobeFromLocal("context-1")?.items[0].name).toBe("白衬衫");
  });

  it("reads catalog and saves selected items through API", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              categories: {
                top: [{ id: "top-shirt-white", category: "top", name: "白衬衫", colors: ["白色"] }],
                bottom: [],
                shoes: [],
                bag: [],
                accessory: [],
                outerwear: [],
                custom: [],
              },
              colors: ["白色"],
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
              items: [
                {
                  id: "top-shirt-white",
                  category: "top",
                  name: "白衬衫",
                  color: "白色",
                  isCustom: false,
                },
              ],
              skipped: false,
            },
            error: null,
          }),
          { status: 200 },
        ),
      );

    await expect(getWardrobeCatalog("token")).resolves.toMatchObject({
      colors: ["白色"],
      categories: { top: [{ name: "白衬衫" }] },
    });
    await expect(
      saveSessionWardrobe("token", {
        contextId: "context-1",
        items: [
          {
            id: "top-shirt-white",
            category: "top",
            name: "白衬衫",
            color: "白色",
            isCustom: false,
          },
        ],
      }),
    ).resolves.toMatchObject({ contextId: "context-1", skipped: false });
  });
});
