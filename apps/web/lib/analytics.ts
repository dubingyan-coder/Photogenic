import type { AnalyticsEventName } from "@/types/domain";

import { readLocalJson, writeLocalJson } from "./local-storage";

const ANALYTICS_KEY = "photogenic.analytics.events";

export type AnalyticsPayload = Record<string, string | number | boolean | null>;

export type StoredAnalyticsEvent = {
  id: string;
  name: AnalyticsEventName;
  properties: AnalyticsPayload;
  occurredAt: string;
};

export function trackEvent(name: AnalyticsEventName, properties: AnalyticsPayload = {}) {
  const events = readLocalJson<StoredAnalyticsEvent[]>(ANALYTICS_KEY, []);
  const event: StoredAnalyticsEvent = {
    id: crypto.randomUUID(),
    name,
    properties,
    occurredAt: new Date().toISOString(),
  };
  writeLocalJson(ANALYTICS_KEY, [...events, event]);
  return event;
}

export function getStoredEvents() {
  return readLocalJson<StoredAnalyticsEvent[]>(ANALYTICS_KEY, []);
}

function countEvents(events: StoredAnalyticsEvent[], name: AnalyticsEventName) {
  return events.filter((event) => event.name === name).length;
}

function rate(numerator: number, denominator: number) {
  return denominator === 0 ? 0 : Number((numerator / denominator).toFixed(4));
}

export function getNorthStarMetrics() {
  const events = getStoredEvents();
  const generatedPlanIds = new Set<string>();
  const actionPlanIds = new Set<string>();
  let checklistExportedCount = 0;
  let shareLinkCreatedCount = 0;
  let shareLinkOpenedCount = 0;

  for (const event of events) {
    const planId = typeof event.properties.plan_id === "string" ? event.properties.plan_id : "";
    if (event.name === "plan_generation_succeeded" && planId) {
      generatedPlanIds.add(planId);
    }
    if (event.name === "checklist_exported") {
      checklistExportedCount += 1;
      if (planId) actionPlanIds.add(planId);
    }
    if (event.name === "share_link_created") {
      shareLinkCreatedCount += 1;
      if (planId) actionPlanIds.add(planId);
    }
    if (event.name === "share_link_opened") {
      shareLinkOpenedCount += 1;
    }
  }

  const generatedPlanCount = generatedPlanIds.size;
  const denominator = Math.max(generatedPlanCount, actionPlanIds.size);
  return {
    generatedPlanCount,
    checklistExportedCount,
    shareLinkCreatedCount,
    shareLinkOpenedCount,
    exportOrSharePlanCount: actionPlanIds.size,
    exportOrShareRate: rate(actionPlanIds.size, denominator),
  };
}

export function getLoginFunnelMetrics() {
  const events = getStoredEvents();
  const loginPageViews = events.filter(
    (event) => event.name === "page_view" && event.properties.page === "/login",
  ).length;
  const verificationCodeRequests = countEvents(events, "verification_code_requested");
  const loginSuccesses = countEvents(events, "login_success");
  const loginFailures = countEvents(events, "login_failure");
  return {
    loginPageViews,
    verificationCodeRequests,
    loginSuccesses,
    loginFailures,
    loginSuccessRate: rate(loginSuccesses, loginSuccesses + loginFailures),
  };
}

export function getInputFlowMetrics() {
  const events = getStoredEvents();
  const profileStarted = countEvents(events, "profile_started");
  const profileCompleted = countEvents(events, "profile_completed");
  const placeInput = countEvents(events, "place_input");
  const placeResolved = countEvents(events, "place_resolved");
  const placeFailed = countEvents(events, "place_failed");
  return {
    profileStarted,
    profileCompleted,
    profileCompletionRate: rate(profileCompleted, profileStarted),
    placeInput,
    placeResolved,
    placeFailed,
    placeResolveRate: rate(placeResolved, placeResolved + placeFailed),
    wardrobeCompleted: countEvents(events, "wardrobe_completed"),
    photoGoalCompleted: countEvents(events, "photo_goal_completed"),
  };
}

export function getPlanFlowMetrics() {
  const events = getStoredEvents();
  const generationStarted = countEvents(events, "plan_generation_started");
  const generationSucceeded = countEvents(events, "plan_generation_succeeded");
  const generationFailed = countEvents(events, "plan_generation_failed");
  const planAdjusted = countEvents(events, "plan_adjusted");
  const satisfactionEvents = events.filter((event) => event.name === "plan_satisfaction_submitted");
  const positiveSatisfaction = satisfactionEvents.filter(
    (event) => event.properties.score === "positive",
  ).length;
  return {
    generationStarted,
    generationSucceeded,
    generationFailed,
    generationCompletionRate: rate(generationSucceeded, generationSucceeded + generationFailed),
    planViewed: countEvents(events, "plan_viewed"),
    planAdjusted,
    averageAdjustmentsPerGeneratedPlan: rate(planAdjusted, generationSucceeded),
    planFavorited: countEvents(events, "plan_favorited"),
    satisfactionSubmitted: satisfactionEvents.length,
    positiveSatisfactionRate: rate(positiveSatisfaction, satisfactionEvents.length),
  };
}

export function getAnalyticsSummary() {
  return {
    login: getLoginFunnelMetrics(),
    input: getInputFlowMetrics(),
    plan: getPlanFlowMetrics(),
    northStar: getNorthStarMetrics(),
  };
}

export function trackPageView(page: string) {
  return trackEvent("page_view", { page });
}

export function trackButtonClick(button: string) {
  return trackEvent("button_click", { button });
}
