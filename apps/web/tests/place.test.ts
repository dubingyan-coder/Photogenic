import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearSelectedPlace,
  readSelectedPlace,
  saveSelectedPlace,
  searchPlaces,
} from "../lib/place";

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

describe("place", () => {
  it("converts place search API response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            query: "Arabica",
            candidates: [
              {
                id: "place-1",
                name: "上海 % Arabica 武康路店",
                address: "上海市徐汇区武康路 374 号",
                opening_hours: "08:00-20:00",
                city: "上海",
                images: [],
                decoration_style: "白色极简咖啡店",
                dominant_colors: ["白色", "木色"],
                lighting: "自然光",
                indoor_outdoor: "mixed",
                photo_spots: ["门头"],
                review_summary: "适合街拍",
                best_photo_time: "下午",
                average_spend: "40-70 元",
                crowd_level: "中",
                style_summary: "极简咖啡",
                sources: [
                  {
                    type: "poi",
                    provider: "mock-poi",
                    source_id: "place-1",
                    retrieved_at: "2026-06-01T00:00:00Z",
                  },
                ],
              },
            ],
            fallback_templates: [],
          },
          error: null,
        }),
        { status: 200 },
      ),
    );

    await expect(searchPlaces("token", "Arabica")).resolves.toMatchObject({
      candidates: [
        {
          openingHours: "08:00-20:00",
          decorationStyle: "白色极简咖啡店",
          indoorOutdoor: "mixed",
          photoSpots: ["门头"],
        },
      ],
    });
  });

  it("persists selected place locally", () => {
    saveSelectedPlace({
      id: "place-1",
      name: "安福路街区",
      images: [],
      dominantColors: ["绿色"],
      photoSpots: ["街角"],
      sources: [],
    });

    expect(readSelectedPlace()?.name).toBe("安福路街区");
    clearSelectedPlace();
    expect(readSelectedPlace()).toBeNull();
  });
});
