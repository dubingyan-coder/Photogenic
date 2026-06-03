import { expect, type Page, type Route, test } from "@playwright/test";

const session = {
  user_id: "user-e2e",
  channel: "phone",
  account: "13800000000",
  token: "token-e2e",
  refresh_token: "refresh-e2e",
  expires_in_seconds: 3600,
};

const serverPlace = {
  id: "place-arabica-wukang",
  name: "上海 % Arabica 武康路店",
  address: "上海市徐汇区武康路 374 号",
  opening_hours: "08:00-20:00",
  city: "上海",
  images: [
    {
      id: "image-place",
      url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 480'><rect width='640' height='480' fill='%23f4f4f5'/><text x='48' y='248' font-size='42'>Arabica</text></svg>",
      alt: "门头",
      source: {
        type: "place_image",
        provider: "mock",
        source_id: "image-place",
        source_url: null,
        retrieved_at: "2026-06-02T00:00:00Z",
      },
    },
  ],
  decoration_style: "白色极简咖啡店",
  dominant_colors: ["白色", "木色"],
  lighting: "下午窗边自然光",
  indoor_outdoor: "mixed",
  photo_spots: ["门头外立面", "窗边座位"],
  review_summary: "适合自然光照片和街角门头构图",
  best_photo_time: "15:00-17:00",
  average_spend: "40-70 元",
  crowd_level: "中",
  style_summary: "极简咖啡与武康路街景结合",
  sources: [
    {
      type: "poi",
      provider: "mock-poi",
      source_id: "place-arabica-wukang",
      source_url: null,
      retrieved_at: "2026-06-02T00:00:00Z",
    },
  ],
};

const serverPlan = {
  id: "plan-e2e",
  user_id: "user-e2e",
  title: "上海 % Arabica 武康路店 出片方案",
  place: serverPlace,
  photo_goal: { presets: ["relaxed", "blogger"], custom_text: "自然一点" },
  wardrobe_items: [
    { id: "top-shirt-white", category: "top", name: "白衬衫", color: "白色", is_custom: false },
  ],
  summary: "围绕白色极简空间和窗边自然光，生成一套松弛但有记忆点的出片方案。",
  main_variant: {
    id: "variant-main",
    title: "主推完整方案",
    style_summary: "松弛自然、干净耐看",
    outfit: {
      top: "白色白衬衫",
      bottom: "直筒牛仔裤",
      shoes: "小白鞋",
      bag: "小号腋下包",
      accessories: ["细耳环", "银色戒指"],
      colors: ["白色", "牛仔蓝", "银色"],
      alternatives: ["可换成浅灰针织开衫"],
      avoid_notes: ["避开荧光色和大面积高饱和图案"],
      purchase_suggestions: ["基础白衬衫 100-200 元区间"],
      reference_image_url:
        "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 480'><rect width='640' height='480' fill='%23eef2ff'/><text x='64' y='246' font-size='42'>Outfit</text></svg>",
    },
    makeup: {
      style: "清透低饱和妆容",
      steps: ["薄底妆", "浅棕色眼影", "自然豆沙色唇膏"],
      reference_image_url:
        "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 480'><rect width='640' height='480' fill='%23fdf2f8'/><text x='64' y='246' font-size='42'>Makeup</text></svg>",
      tutorials: [
        {
          id: "tutorial-makeup",
          title: "清透底妆教程",
          cover_url:
            "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'><rect width='640' height='360' fill='%23fff7ed'/></svg>",
          platform: "小红书",
          creator_name: "外部创作者",
          url: "https://www.xiaohongshu.com/search_result?keyword=test",
        },
      ],
    },
    hair: {
      style: "锁骨发轻蓬松整理",
      change_suggestions: ["保留黑茶色", "发尾向外轻轻带弧度"],
      accessories: ["细发夹"],
      reference_image_url:
        "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 480'><rect width='640' height='480' fill='%23ecfdf5'/><text x='64' y='246' font-size='42'>Hair</text></svg>",
      tutorials: [
        {
          id: "tutorial-hair",
          title: "锁骨发整理教程",
          cover_url:
            "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'><rect width='640' height='360' fill='%23f0fdf4'/></svg>",
          platform: "Bilibili",
          creator_name: "外部创作者",
          url: "https://search.bilibili.com/all?keyword=test",
        },
      ],
    },
    poses: [
      {
        id: "pose-window",
        camera_position: "窗边座位",
        action: "侧身坐下，手扶咖啡杯",
        hands_and_feet: "一手扶杯，一脚轻轻前伸",
        expression: "自然微笑",
        gaze: "看向窗外",
        composition: "人物放在三分线右侧",
        reference_image_url:
          "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 480'><rect width='640' height='480' fill='%23f5f5f5'/><text x='64' y='246' font-size='42'>Pose</text></svg>",
      },
    ],
    shooting_guide: {
      lens: "2x",
      orientation: "竖构图",
      distance: "2 米",
      angle: "平视略低",
      burst_advice: "连续拍 8-10 张，保留自然转头瞬间",
      directing_tips: ["让被拍者先看窗外再回头"],
      clutter_avoidance_tips: ["避开吧台排队人群", "用门框遮挡杂物"],
    },
  },
  alternative_variants: [
    {
      id: "variant-alt",
      title: "备选风格",
      style_summary: "更甜一点",
      outfit: {
        top: "浅粉针织",
        bottom: "米白半裙",
        shoes: "芭蕾平底鞋",
        bag: "小圆包",
        accessories: ["珍珠耳钉"],
        colors: ["浅粉", "米白"],
        alternatives: ["奶油色开衫"],
        avoid_notes: ["避免过多蕾丝"],
        purchase_suggestions: ["基础半裙"],
        reference_image_url:
          "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'></svg>",
      },
      makeup: {
        style: "柔和粉调",
        steps: ["腮红轻扫"],
        reference_image_url:
          "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'></svg>",
        tutorials: [],
      },
      hair: {
        style: "半扎发",
        change_suggestions: ["发顶轻蓬松"],
        accessories: ["蝴蝶结发夹"],
        reference_image_url:
          "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'></svg>",
        tutorials: [],
      },
      poses: [],
      shooting_guide: {
        lens: "1x",
        orientation: "竖构图",
        distance: "1.5 米",
        angle: "平视",
        burst_advice: "轻微走动连拍",
        directing_tips: ["自然摆动裙摆"],
        clutter_avoidance_tips: ["避开高峰"],
      },
    },
  ],
  checklist: {
    items: [
      { id: "check-clothes", label: "确认白衬衫和直筒牛仔裤", category: "clothes", checked: false },
      { id: "check-makeup", label: "带上豆沙色唇膏补妆", category: "makeup", checked: false },
      { id: "check-trip", label: "出发前确认营业时间", category: "pre_trip", checked: false },
    ],
  },
  version: 1,
  created_at: "2026-06-02T00:00:00Z",
  updated_at: "2026-06-02T00:00:00Z",
};

function publicSnapshot() {
  const snapshot = structuredClone(serverPlan) as Partial<typeof serverPlan> & { user_id?: string };
  delete snapshot.user_id;
  return snapshot;
}

function apiData(data: unknown) {
  return { data, error: null };
}

function apiError(code: string, message: string) {
  return { data: null, error: { code, message } };
}

async function fulfillJson(route: Route, body: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

async function mockApi(page: Page) {
  await page.route("http://localhost:8000/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();

    if (path === "/auth/code" && method === "POST") {
      await fulfillJson(
        route,
        apiData({
          channel: "phone",
          account: session.account,
          expires_in_seconds: 300,
          retry_after_seconds: 60,
          mock_code: "123456",
        }),
      );
      return;
    }

    if (path === "/auth/verify" && method === "POST") {
      await fulfillJson(route, apiData(session));
      return;
    }

    if (path === "/profiles/me" && method === "GET") {
      await fulfillJson(route, apiError("profile_not_found", "个人档案不存在"), 404);
      return;
    }

    if (path === "/profiles/me" && method === "PUT") {
      await fulfillJson(
        route,
        apiData({
          id: "profile-e2e",
          user_id: "user-e2e",
          expression: "自然女性化",
          age_range: "25-30",
          height: "165cm",
          body_type: "匀称",
          skin_tone: "中性一白",
          face_shape: "鹅蛋脸",
          hair_length: "锁骨发",
          hair_color: "黑茶色",
          daily_style: ["简洁", "松弛"],
          exposure_preference: "低露肤",
          makeup_skill: "日常熟练",
          outfit_avoids: ["牛仔裤"],
          region_season: "上海春季",
          privacy_consent: true,
          created_at: "2026-06-02T00:00:00Z",
          updated_at: "2026-06-02T00:00:00Z",
        }),
      );
      return;
    }

    if (path === "/profiles/me" && method === "DELETE") {
      await fulfillJson(route, apiData({ deleted: true }));
      return;
    }

    if (path === "/places/templates" && method === "GET") {
      await fulfillJson(route, apiData([serverPlace]));
      return;
    }

    if (path === "/places/search" && method === "GET") {
      const query = url.searchParams.get("query") ?? "";
      await fulfillJson(
        route,
        apiData({
          query,
          candidates: query.includes("不存在") ? [] : [serverPlace],
          fallback_templates: [serverPlace],
        }),
      );
      return;
    }

    if (path === "/plans/generation-tasks" && method === "POST") {
      await fulfillJson(
        route,
        apiData({
          id: "task-e2e",
          status: "succeeded",
          attempts: 0,
          plan: serverPlan,
          fallback_used: false,
          warnings: [],
          error: null,
        }),
      );
      return;
    }

    if (path === "/plans/generation-tasks/task-failed/retry" && method === "POST") {
      const fallbackPlan = structuredClone(serverPlan);
      fallbackPlan.main_variant.title = "通用主推方案";
      fallbackPlan.summary = "AI 失败后使用通用模板兜底生成。";
      await fulfillJson(
        route,
        apiData({
          id: "task-failed",
          status: "succeeded",
          attempts: 1,
          plan: fallbackPlan,
          fallback_used: true,
          warnings: ["已使用兜底模板生成基础方案。"],
          error: null,
        }),
      );
      return;
    }

    if (path === "/plans/plan-e2e/adjust" && method === "POST") {
      const body = JSON.parse(request.postData() ?? "{}") as { preset?: string };
      const adjustedPlan = structuredClone(serverPlan);
      adjustedPlan.version = 2;
      if (body.preset === "change_style") {
        await fulfillJson(
          route,
          apiData({
            plan: adjustedPlan,
            applied_summary: "换风格",
            adjustment_count: 1,
            taboo_hits: ["牛仔裤"],
            warnings: [],
          }),
        );
        return;
      }
      if (body.preset === "avoid_taboo") {
        adjustedPlan.version = 3;
        adjustedPlan.main_variant.outfit.bottom = "卡其直筒裤";
        await fulfillJson(
          route,
          apiData({
            plan: adjustedPlan,
            applied_summary: "一键替换雷区",
            adjustment_count: 2,
            taboo_hits: [],
            warnings: ["已替换命中的穿搭雷区。"],
          }),
        );
        return;
      }
      adjustedPlan.main_variant.outfit.bottom = "中长 A 字半裙或利落伞裙";
      await fulfillJson(
        route,
        apiData({
          plan: adjustedPlan,
          applied_summary: "换成裙装",
          adjustment_count: 1,
          taboo_hits: [],
          warnings: ["已调整为裙装版本。"],
        }),
      );
      return;
    }

    if (path === "/plans/plan-e2e/checklist/export" && method === "POST") {
      await fulfillJson(
        route,
        apiData({
          plan_id: "plan-e2e",
          filename: "arabica-checklist-v1.txt",
          text: "上海 % Arabica 武康路店 出片方案 准备清单\n## 衣服\n- [ ] 白衬衫",
        }),
      );
      return;
    }

    if (path === "/plans/plan-e2e/share-links" && method === "POST") {
      await fulfillJson(
        route,
        apiData({
          share_link: {
            id: "share-link-e2e",
            plan_id: "plan-e2e",
            token: "share-token-e2e",
            public_snapshot: publicSnapshot(),
            created_at: "2026-06-02T00:00:00Z",
            expires_at: null,
          },
        }),
      );
      return;
    }

    if (path === "/plans/share-links/share-token-e2e" && method === "GET") {
      await fulfillJson(
        route,
        apiData({ token: "share-token-e2e", public_snapshot: publicSnapshot() }),
      );
      return;
    }

    if (path === "/plans/share-links/missing-token" && method === "GET") {
      await fulfillJson(route, apiError("share_link_not_found", "分享链接不存在或已失效"), 404);
      return;
    }

    if (path === "/plans" && method === "GET") {
      await fulfillJson(route, apiData({ plans: [serverPlan] }));
      return;
    }

    if (path === "/plans/favorites" && method === "GET") {
      await fulfillJson(
        route,
        apiData({
          items: [
            {
              favorite: {
                id: "favorite-e2e",
                user_id: "user-e2e",
                plan_id: "plan-e2e",
                created_at: "2026-06-02T00:00:00Z",
              },
              plan: serverPlan,
            },
          ],
        }),
      );
      return;
    }

    if (path === "/plans/plan-e2e/favorite" && method === "POST") {
      await fulfillJson(
        route,
        apiData({
          favorite: {
            id: "favorite-e2e",
            user_id: "user-e2e",
            plan_id: "plan-e2e",
            created_at: "2026-06-02T00:00:00Z",
          },
          plan: serverPlan,
        }),
      );
      return;
    }

    if (path === "/plans/plan-e2e/favorite" && method === "DELETE") {
      await fulfillJson(route, apiData({ deleted: true, plan_id: "plan-e2e" }));
      return;
    }

    if (path === "/plans/plan-e2e" && method === "DELETE") {
      await fulfillJson(route, apiData({ deleted: true, plan_id: "plan-e2e" }));
      return;
    }

    await fulfillJson(route, apiError("unmocked_request", `${method} ${path}`), 500);
  });
}

async function seedSession(page: Page) {
  await page.goto("/");
  await page.evaluate((value) => {
    window.localStorage.setItem("photogenic.auth.session", JSON.stringify(value));
  }, session);
}

async function seedGenerationState(page: Page) {
  await seedSession(page);
  await page.addInitScript(() => {
    Object.defineProperty(window.navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          window.localStorage.setItem("photogenic.test.clipboard", text);
        },
      },
    });
  });
  await page.evaluate(
    ({ place, goal }) => {
      window.localStorage.setItem("photogenic.generation.context", JSON.stringify("context-e2e"));
      window.localStorage.setItem("photogenic.photo-goal.context", JSON.stringify("context-e2e"));
      window.localStorage.setItem(
        "photogenic.photo-goal.context.context-e2e",
        JSON.stringify(goal),
      );
      window.localStorage.setItem("photogenic.place.selected", JSON.stringify(place));
    },
    {
      place: {
        id: serverPlace.id,
        name: serverPlace.name,
        address: serverPlace.address,
        openingHours: serverPlace.opening_hours,
        city: serverPlace.city,
        images: serverPlace.images.map((image) => ({
          id: image.id,
          url: image.url,
          alt: image.alt,
          source: {
            type: image.source.type,
            provider: image.source.provider,
            sourceId: image.source.source_id,
            sourceUrl: image.source.source_url,
            retrievedAt: image.source.retrieved_at,
          },
        })),
        decorationStyle: serverPlace.decoration_style,
        dominantColors: serverPlace.dominant_colors,
        lighting: serverPlace.lighting,
        indoorOutdoor: serverPlace.indoor_outdoor,
        photoSpots: serverPlace.photo_spots,
        reviewSummary: serverPlace.review_summary,
        bestPhotoTime: serverPlace.best_photo_time,
        averageSpend: serverPlace.average_spend,
        crowdLevel: serverPlace.crowd_level,
        styleSummary: serverPlace.style_summary,
        sources: serverPlace.sources.map((source) => ({
          type: source.type,
          provider: source.provider,
          sourceId: source.source_id,
          sourceUrl: source.source_url,
          retrievedAt: source.retrieved_at,
        })),
      },
      goal: { contextId: "context-e2e", goal: { presets: ["relaxed"], customText: "自然一点" } },
    },
  );
}

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("登录页面支持手机号验证码登录", async ({ page }) => {
  await page.goto("/login");

  await page.getByPlaceholder("请输入 11 位手机号").fill("13800000000");
  await page.getByRole("button", { name: "获取验证码" }).click();
  await expect(page.getByText("本地 mock 验证码：123456")).toBeVisible();

  await page.getByPlaceholder("请输入验证码").fill("123456");
  await page.getByRole("button", { name: "登录并继续" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByText("Photogenic")).toBeVisible();
});

test("个人档案页面支持创建、编辑和删除", async ({ page }) => {
  await seedSession(page);
  await page.goto("/profile");

  await page.getByRole("button", { name: "自然女性化" }).click();
  await page.getByRole("button", { name: "25-30" }).click();
  await page.getByLabel("身高").fill("165cm");
  await page.getByRole("button", { name: "匀称" }).click();
  await page.getByRole("button", { name: "中性一白" }).click();
  await page.getByRole("button", { name: "鹅蛋脸" }).click();
  await page.getByRole("button", { name: "锁骨发" }).click();
  await page.getByRole("button", { name: "黑茶色" }).click();
  await page.getByRole("button", { name: "简洁" }).click();
  await page.getByRole("button", { name: "松弛" }).click();
  await page.getByRole("button", { name: "低露肤" }).click();
  await page.getByRole("button", { name: "日常熟练" }).click();
  await page.getByRole("button", { name: "荧光色" }).click();
  await page.getByLabel("季节地域").fill("上海春季");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "保存个人档案" }).click();

  await expect(page.getByText("个人档案已保存")).toBeVisible();
  await expect(page.getByText("100%")).toBeVisible();

  await page.getByRole("button", { name: "删除档案" }).click();
  await expect(page.getByText("个人档案已删除")).toBeVisible();
});

test("地点输入页面支持候选选择和识别失败兜底", async ({ page }) => {
  await seedSession(page);
  await page.goto("/place");

  await page.getByPlaceholder("例如 上海 % Arabica 武康路店").fill("上海 % Arabica 武康路店");
  await page.getByRole("button", { name: /识别地点/ }).click();
  await expect(page.getByRole("heading", { name: "候选地点" })).toBeVisible();
  await page
    .getByRole("button", { name: /上海 % Arabica 武康路店/ })
    .first()
    .click();
  await expect(page.getByText("已选择地点")).toBeVisible();

  await page.getByPlaceholder("例如 上海 % Arabica 武康路店").fill("不存在的地点");
  await page.getByRole("button", { name: /识别地点/ }).click();
  await expect(page.getByText("暂时没有识别到候选地点")).toBeVisible();
  await expect(page.getByRole("heading", { name: "热门地点模板" })).toBeVisible();
});

test("方案详情页支持生成、调整、雷区替换、导出和分享", async ({ page }) => {
  await seedGenerationState(page);
  await page.goto("/plan");

  await page.getByRole("button", { name: /生成方案/ }).click();
  await expect(
    page.getByRole("heading", { name: "上海 % Arabica 武康路店 出片方案" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "准备清单" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "同伴拍摄指导" })).toBeVisible();

  await page.getByRole("button", { name: "满意" }).click();
  await expect(page.getByText("已记录满意反馈。")).toBeVisible();

  await page.getByRole("button", { name: "换成裙装" }).click();
  await expect(page.getByText("已应用：换成裙装")).toBeVisible();
  await expect(page.getByText("中长 A 字半裙或利落伞裙")).toBeVisible();

  await page.getByRole("button", { name: "换风格" }).click();
  await expect(page.getByText("命中雷区：牛仔裤")).toBeVisible();
  await page.getByRole("button", { name: "一键替换雷区" }).click();
  await expect(page.getByText("已替换命中的穿搭雷区。")).toBeVisible();
  await expect(page.getByText("卡其直筒裤")).toBeVisible();

  await page.getByRole("button", { name: "复制清单" }).click();
  await expect(page.getByText("准备清单已复制。")).toBeVisible();

  await page.getByRole("button", { name: "生成分享链接" }).click();
  await expect(page.getByText("分享链接已生成并复制。")).toBeVisible();
  await expect(page.getByText("/share/share-token-e2e")).toBeVisible();
});

test("AI 失败后可以重试并使用兜底模板", async ({ page }) => {
  await page.unroute("http://localhost:8000/**");
  await mockApi(page);
  await page.route("http://localhost:8000/plans/generation-tasks", async (route) => {
    await fulfillJson(
      route,
      apiData({
        id: "task-failed",
        status: "failed",
        attempts: 0,
        plan: null,
        fallback_used: false,
        warnings: [],
        error: "AI 方案生成暂时失败",
      }),
    );
  });
  await seedGenerationState(page);
  await page.goto("/plan");

  await page.getByRole("button", { name: /生成方案/ }).click();
  await expect(page.getByText("AI 方案生成暂时失败")).toBeVisible();

  await page.getByRole("button", { name: "失败后重试" }).click();
  await expect(page.getByText("通用主推方案")).toBeVisible();
  await expect(page.getByText("已使用兜底模板生成基础方案。")).toBeVisible();
});

test("图片生成失败时不阻塞文字方案展示", async ({ page }) => {
  await page.unroute("http://localhost:8000/**");
  await mockApi(page);
  await page.route("http://localhost:8000/plans/generation-tasks", async (route) => {
    await fulfillJson(
      route,
      apiData({
        id: "task-image-failed",
        status: "succeeded",
        attempts: 0,
        plan: serverPlan,
        fallback_used: false,
        warnings: ["图片生成暂时失败，已使用占位图。"],
        error: null,
      }),
    );
  });
  await seedGenerationState(page);
  await page.goto("/plan");

  await page.getByRole("button", { name: /生成方案/ }).click();
  await expect(page.getByText("图片生成暂时失败，已使用占位图。")).toBeVisible();
  await expect(page.getByRole("heading", { name: "穿搭推荐" })).toBeVisible();
});

test("分享页为只读并处理失效链接", async ({ page }) => {
  await page.goto("/share/share-token-e2e");

  await expect(page.getByText("只读分享方案")).toBeVisible();
  await expect(page.getByRole("heading", { name: "机位、姿势和拍摄指导" })).toBeVisible();
  await expect(page.getByRole("button", { name: /提交调整|生成方案|收藏/ })).toHaveCount(0);

  await page.goto("/share/missing-token");
  await expect(page.getByText("分享链接不可用")).toBeVisible();
  await expect(page.getByText("分享链接不存在或已失效")).toBeVisible();
});

test("历史和收藏页面支持查看、收藏、取消收藏和删除", async ({ page }) => {
  await seedSession(page);
  await page.goto("/history");

  await expect(page.getByRole("heading", { name: "历史记录" })).toBeVisible();
  await expect(page.getByText("上海 % Arabica 武康路店 出片方案")).toBeVisible();
  await page.getByRole("button", { name: "收藏" }).click();
  await expect(page.getByText("上海 % Arabica 武康路店 出片方案")).toBeVisible();

  await page.goto("/favorites");
  await expect(page.getByRole("heading", { name: "收藏夹" })).toBeVisible();
  await page.getByRole("button", { name: "取消收藏" }).click();

  await page.goto("/history");
  await page.getByRole("button", { name: "删除" }).click();
  await expect(page.getByText("上海 % Arabica 武康路店 出片方案")).toHaveCount(0);
});

test("核心工作台在桌面、平板和手机宽度没有水平溢出", async ({ page }) => {
  await seedGenerationState(page);
  await page.evaluate(
    (plan) => {
      window.localStorage.setItem("photogenic.plan.last", JSON.stringify(plan));
    },
    {
      id: "plan-e2e",
      userId: "user-e2e",
      title: serverPlan.title,
      place: {
        id: serverPlace.id,
        name: serverPlace.name,
        address: serverPlace.address,
        openingHours: serverPlace.opening_hours,
        city: serverPlace.city,
        images: [],
        decorationStyle: serverPlace.decoration_style,
        dominantColors: serverPlace.dominant_colors,
        lighting: serverPlace.lighting,
        indoorOutdoor: serverPlace.indoor_outdoor,
        photoSpots: serverPlace.photo_spots,
        reviewSummary: serverPlace.review_summary,
        bestPhotoTime: serverPlace.best_photo_time,
        averageSpend: serverPlace.average_spend,
        crowdLevel: serverPlace.crowd_level,
        styleSummary: serverPlace.style_summary,
        sources: [],
      },
      photoGoal: { presets: ["relaxed"], customText: "自然一点" },
      wardrobeItems: [
        { id: "top-shirt-white", category: "top", name: "白衬衫", color: "白色", isCustom: false },
      ],
      summary: serverPlan.summary,
      mainVariant: {
        id: "variant-main",
        title: "主推完整方案",
        styleSummary: "松弛自然、干净耐看",
        outfit: {
          top: "白色白衬衫",
          bottom: "一段很长很长但仍然应该换行展示的直筒牛仔裤描述用于测试长文本",
          shoes: "小白鞋",
          bag: "小号腋下包",
          accessories: ["细耳环"],
          colors: ["白色"],
          alternatives: ["可换成浅灰针织开衫"],
          avoidNotes: ["避开荧光色"],
          purchaseSuggestions: ["基础白衬衫"],
        },
        makeup: { style: "清透低饱和妆容", steps: ["薄底妆"], tutorials: [] },
        hair: {
          style: "锁骨发轻蓬松整理",
          changeSuggestions: ["保留黑茶色"],
          accessories: ["细发夹"],
          tutorials: [],
        },
        poses: [
          {
            id: "pose-window",
            cameraPosition: "窗边座位",
            action: "侧身坐下",
            handsAndFeet: "一手扶杯",
            expression: "自然微笑",
            gaze: "看向窗外",
            composition: "三分线",
          },
        ],
        shootingGuide: {
          lens: "2x",
          orientation: "竖构图",
          distance: "2 米",
          angle: "平视略低",
          burstAdvice: "连续拍",
          directingTips: ["慢慢转头"],
          clutterAvoidanceTips: ["避开排队人群"],
        },
      },
      alternativeVariants: [],
      checklist: {
        items: [
          { id: "check-trip", label: "出发前确认营业时间", category: "pre_trip", checked: false },
        ],
      },
      version: 1,
      createdAt: "2026-06-02T00:00:00Z",
      updatedAt: "2026-06-02T00:00:00Z",
    },
  );

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 820, height: 1180 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/plan");
    await expect(page.getByRole("button", { name: /重新生成方案/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "准备清单" })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(2);
  }
});
