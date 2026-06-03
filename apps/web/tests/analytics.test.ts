import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getAnalyticsSummary,
  getInputFlowMetrics,
  getLoginFunnelMetrics,
  getNorthStarMetrics,
  getPlanFlowMetrics,
  getStoredEvents,
  trackEvent,
  trackPageView,
} from "../lib/analytics";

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
  vi.stubGlobal("crypto", { randomUUID: () => "event-1" });
});

describe("analytics", () => {
  it("stores analytics events in localStorage", () => {
    const event = trackEvent("login_success", { method: "email" });

    expect(event.id).toBe("event-1");
    expect(getStoredEvents()).toHaveLength(1);
    expect(getStoredEvents()[0].properties.method).toBe("email");
  });

  it("summarizes checklist export and share rate", () => {
    trackEvent("plan_generation_succeeded", { plan_id: "plan-1" });
    trackEvent("plan_generation_succeeded", { plan_id: "plan-2" });
    trackEvent("checklist_exported", { plan_id: "plan-1", mode: "copy" });
    trackEvent("share_link_created", { plan_id: "plan-1" });
    trackEvent("share_link_opened", { plan_id: "plan-1" });

    expect(getNorthStarMetrics()).toEqual({
      generatedPlanCount: 2,
      checklistExportedCount: 1,
      shareLinkCreatedCount: 1,
      shareLinkOpenedCount: 1,
      exportOrSharePlanCount: 1,
      exportOrShareRate: 0.5,
    });
  });

  it("summarizes login, input, and plan flow metrics", () => {
    trackPageView("/login");
    trackEvent("verification_code_requested", { channel: "email" });
    trackEvent("login_success", { channel: "email" });
    trackEvent("profile_started");
    trackEvent("profile_completed", { completion_rate: 1 });
    trackEvent("place_input", { query: "咖啡店" });
    trackEvent("place_resolved", { query: "咖啡店" });
    trackEvent("wardrobe_completed", { item_count: 2 });
    trackEvent("photo_goal_completed", { preset_count: 2 });
    trackEvent("plan_generation_started", { plan_id: "plan-1" });
    trackEvent("plan_generation_succeeded", { plan_id: "plan-1" });
    trackEvent("plan_viewed", { plan_id: "plan-1" });
    trackEvent("plan_adjusted", { plan_id: "plan-1" });
    trackEvent("plan_favorited", { plan_id: "plan-1" });
    trackEvent("plan_satisfaction_submitted", { plan_id: "plan-1", score: "positive" });

    expect(getLoginFunnelMetrics().loginSuccessRate).toBe(1);
    expect(getInputFlowMetrics().profileCompletionRate).toBe(1);
    expect(getInputFlowMetrics().placeResolveRate).toBe(1);
    expect(getPlanFlowMetrics()).toMatchObject({
      generationStarted: 1,
      generationSucceeded: 1,
      planViewed: 1,
      planAdjusted: 1,
      averageAdjustmentsPerGeneratedPlan: 1,
      planFavorited: 1,
      satisfactionSubmitted: 1,
      positiveSatisfactionRate: 1,
    });
    expect(getAnalyticsSummary().northStar.generatedPlanCount).toBe(1);
  });
});
