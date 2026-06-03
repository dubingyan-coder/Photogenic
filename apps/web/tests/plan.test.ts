import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  adjustPlan,
  createPlanGenerationTask,
  createPlanShareLink,
  deleteHistoryPlan,
  exportPlanChecklist,
  favoritePlan,
  getPublicPlanShare,
  listFavoritePlans,
  listHistoryPlans,
  readLastPlan,
  retryPlanGenerationTask,
  unfavoritePlan,
} from "../lib/plan";

const serverPlan = {
  id: "plan-1",
  user_id: "user-1",
  title: "上海 % Arabica 武康路店 出片方案",
  place: {
    id: "place-1",
    name: "上海 % Arabica 武康路店",
    address: "上海市徐汇区武康路 374 号",
    opening_hours: "08:00-20:00",
    city: "上海",
    images: [
      {
        id: "image-1",
        url: "",
        alt: "门头",
        source: {
          type: "place_image",
          provider: "mock",
          source_id: "image-1",
          source_url: null,
          retrieved_at: "2026-06-02T00:00:00Z",
        },
      },
    ],
    decoration_style: "白色极简咖啡店",
    dominant_colors: ["白色", "木色"],
    lighting: "窗边自然光",
    indoor_outdoor: "mixed",
    photo_spots: ["门头外立面"],
    review_summary: "适合自然光照片",
    best_photo_time: "下午",
    average_spend: "40-70 元",
    crowd_level: "中",
    style_summary: "极简咖啡",
    sources: [
      {
        type: "poi",
        provider: "mock",
        source_id: "place-1",
        source_url: null,
        retrieved_at: "2026-06-02T00:00:00Z",
      },
    ],
  },
  photo_goal: { presets: ["relaxed"], custom_text: "自然一点" },
  wardrobe_items: [
    { id: "item-1", category: "top", name: "白衬衫", color: "白色", is_custom: false },
  ],
  summary: "完整方案",
  main_variant: {
    id: "variant-main",
    title: "主推完整方案",
    style_summary: "松弛自然",
    outfit: {
      top: "白衬衫",
      bottom: "直筒牛仔裤",
      shoes: "小白鞋",
      bag: "小包",
      accessories: ["耳饰"],
      colors: ["白色"],
      alternatives: ["同色系基础款"],
      avoid_notes: ["避开荧光色"],
      purchase_suggestions: ["基础款"],
      reference_image_url: "data:image/svg+xml;utf8,outfit",
    },
    makeup: {
      style: "清透妆",
      steps: ["薄底妆"],
      reference_image_url: "data:image/svg+xml;utf8,makeup",
      tutorials: [
        {
          id: "tutorial-1",
          title: "清透底妆教程",
          cover_url: "data:image/svg+xml;utf8,cover",
          platform: "小红书",
          creator_name: "外部创作者",
          url: "https://www.xiaohongshu.com/search_result?keyword=test",
        },
      ],
    },
    hair: {
      style: "轻整理",
      change_suggestions: ["保留发色"],
      accessories: ["发夹"],
      reference_image_url: "data:image/svg+xml;utf8,hair",
      tutorials: [],
    },
    poses: [
      {
        id: "pose-1",
        camera_position: "窗边",
        action: "侧身",
        hands_and_feet: "手拿杯",
        expression: "自然微笑",
        gaze: "看向窗边",
        composition: "三分线",
        reference_image_url: "data:image/svg+xml;utf8,pose",
      },
    ],
    shooting_guide: {
      lens: "2x",
      orientation: "竖构图",
      distance: "2 米",
      angle: "平视",
      burst_advice: "连拍",
      directing_tips: ["慢一点"],
      clutter_avoidance_tips: ["避开路人"],
    },
  },
  alternative_variants: [],
  checklist: { items: [{ id: "check-1", label: "确认服装", category: "clothes", checked: false }] },
  version: 1,
  created_at: "2026-06-02T00:00:00Z",
  updated_at: "2026-06-02T00:00:00Z",
};

const taskResponse = {
  id: "task-1",
  status: "succeeded",
  attempts: 0,
  plan: serverPlan,
  fallback_used: false,
  warnings: [],
  error: null,
};

const serverFavorite = {
  id: "favorite-1",
  user_id: "user-1",
  plan_id: "plan-1",
  created_at: "2026-06-02T00:00:00Z",
};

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

describe("plan api", () => {
  it("maps generated plan data to frontend shape and caches the last plan", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ data: taskResponse, error: null }), { status: 200 }),
    );

    const task = await createPlanGenerationTask("token", {
      contextId: "context-1",
      place: {
        id: "place-1",
        name: "上海 % Arabica 武康路店",
        images: [],
        dominantColors: ["白色"],
        photoSpots: ["窗边"],
        sources: [],
      },
    });

    expect(task.plan?.mainVariant.outfit.referenceImageUrl).toContain("outfit");
    expect(task.plan?.mainVariant.makeup.tutorials[0].creatorName).toBe("外部创作者");
    expect(task.plan?.mainVariant.poses[0].cameraPosition).toBe("窗边");
    expect(readLastPlan()?.place.openingHours).toBe("08:00-20:00");
  });

  it("maps retry responses and preserves warnings", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: { ...taskResponse, attempts: 1, warnings: ["已使用占位图"] },
          error: null,
        }),
        { status: 200 },
      ),
    );

    const task = await retryPlanGenerationTask("token", "task-1", { simulateImageFailure: true });

    expect(task.attempts).toBe(1);
    expect(task.warnings).toEqual(["已使用占位图"]);
    expect(readLastPlan()?.id).toBe("plan-1");
  });

  it("maps adjusted plan responses and caches the adjusted version", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            plan: {
              ...serverPlan,
              version: 2,
              main_variant: {
                ...serverPlan.main_variant,
                outfit: {
                  ...serverPlan.main_variant.outfit,
                  bottom: "中长 A 字半裙或利落伞裙",
                },
              },
            },
            applied_summary: "换成裙装",
            adjustment_count: 1,
            taboo_hits: [],
            warnings: ["已调整"],
          },
          error: null,
        }),
        { status: 200 },
      ),
    );

    const result = await adjustPlan("token", "plan-1", { preset: "switch_to_skirt" });

    expect(result.appliedSummary).toBe("换成裙装");
    expect(result.plan.version).toBe(2);
    expect(result.plan.mainVariant.outfit.bottom).toBe("中长 A 字半裙或利落伞裙");
    expect(result.warnings).toEqual(["已调整"]);
    expect(readLastPlan()?.version).toBe(2);
  });

  it("maps checklist export responses", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            plan_id: "plan-1",
            filename: "arabica-checklist-v1.txt",
            text: "准备清单\n## 衣服\n- [ ] 白衬衫",
          },
          error: null,
        }),
        { status: 200 },
      ),
    );

    const exported = await exportPlanChecklist("token", "plan-1");

    expect(exported.planId).toBe("plan-1");
    expect(exported.filename).toBe("arabica-checklist-v1.txt");
    expect(exported.text).toContain("## 衣服");
  });

  it("maps created share links and public share snapshots", async () => {
    const publicSnapshot = { ...serverPlan };
    delete (publicSnapshot as Partial<typeof serverPlan> & { user_id?: string }).user_id;

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              share_link: {
                id: "share-1",
                plan_id: "plan-1",
                token: "share-token",
                public_snapshot: publicSnapshot,
                created_at: "2026-06-02T00:00:00Z",
                expires_at: null,
              },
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
              token: "share-token",
              public_snapshot: publicSnapshot,
            },
            error: null,
          }),
          { status: 200 },
        ),
      );

    const share = await createPlanShareLink("token", "plan-1");
    const publicShare = await getPublicPlanShare("share-token");

    expect(share.publicSnapshot.title).toBe(serverPlan.title);
    expect(share.publicSnapshot).not.toHaveProperty("userId");
    expect(publicShare.publicSnapshot.mainVariant.shootingGuide.lens).toBe("2x");
    expect(publicShare.publicSnapshot.checklist.items[0].category).toBe("clothes");
  });

  it("maps history and delete responses", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { plans: [serverPlan] }, error: null }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { deleted: true, plan_id: "plan-1" }, error: null }), {
          status: 200,
        }),
      );

    const plans = await listHistoryPlans("token");
    const deleted = await deleteHistoryPlan("token", "plan-1");

    expect(plans[0].place.name).toBe("上海 % Arabica 武康路店");
    expect(deleted).toEqual({ deleted: true, planId: "plan-1" });
  });

  it("maps favorite, unfavorite, and favorite list responses", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ data: { favorite: serverFavorite, plan: serverPlan }, error: null }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { items: [{ favorite: serverFavorite, plan: serverPlan }] },
            error: null,
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { deleted: true, plan_id: "plan-1" }, error: null }), {
          status: 200,
        }),
      );

    const favorited = await favoritePlan("token", "plan-1");
    const favorites = await listFavoritePlans("token");
    const unfavorited = await unfavoritePlan("token", "plan-1");

    expect(favorited.favorite.planId).toBe("plan-1");
    expect(favorites[0].favorite.userId).toBe("user-1");
    expect(favorites[0].plan.mainVariant.title).toBe("主推完整方案");
    expect(unfavorited).toEqual({ deleted: true, planId: "plan-1" });
  });
});
