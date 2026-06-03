import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  calculateProfileCompletion,
  clearLocalProfile,
  getMyProfile,
  readLocalProfile,
  saveProfileToLocal,
} from "../lib/profile";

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

describe("profile", () => {
  it("calculates required profile completion", () => {
    const completion = calculateProfileCompletion({
      expression: "自然女性化",
      ageRange: "",
      height: "165cm",
      dailyStyle: [],
      privacyConsent: true,
    });

    expect(completion.canGeneratePlan).toBe(false);
    expect(completion.missingFields).toContain("ageRange");
    expect(completion.missingFields).toContain("dailyStyle");
  });

  it("persists and clears local profile", () => {
    saveProfileToLocal({
      id: "profile-1",
      userId: "user-1",
      expression: "中性利落",
      ageRange: "25-30",
      height: "168cm",
      bodyType: "匀称",
      skinTone: "中性一白",
      faceShape: "鹅蛋脸",
      hairLength: "锁骨发",
      hairColor: "黑茶色",
      dailyStyle: ["简洁"],
      exposurePreference: "低露肤",
      makeupSkill: "日常熟练",
      outfitAvoids: ["荧光色"],
      regionSeason: "上海春季",
      privacyConsent: true,
      createdAt: "2026-06-01T00:00:00Z",
      updatedAt: "2026-06-01T00:00:00Z",
    });

    expect(readLocalProfile()?.userId).toBe("user-1");
    clearLocalProfile();
    expect(readLocalProfile()).toBeNull();
  });

  it("converts profile fields from API response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            id: "profile-1",
            user_id: "mock-user",
            expression: "自然女性化",
            age_range: "25-30",
            height: "165cm",
            body_type: "匀称",
            skin_tone: "中性一白",
            face_shape: "鹅蛋脸",
            hair_length: "锁骨发",
            hair_color: "黑茶色",
            daily_style: ["松弛"],
            exposure_preference: "低露肤",
            makeup_skill: "日常熟练",
            outfit_avoids: ["荧光色"],
            region_season: "上海春季",
            privacy_consent: true,
            created_at: "2026-06-01T00:00:00Z",
            updated_at: "2026-06-01T00:00:00Z",
          },
          error: null,
        }),
        { status: 200 },
      ),
    );

    await expect(getMyProfile("token")).resolves.toMatchObject({
      userId: "mock-user",
      ageRange: "25-30",
      dailyStyle: ["松弛"],
      privacyConsent: true,
    });
  });
});
