import { describe, expectTypeOf, it } from "vitest";
import type {
  AIPlanInputContext,
  AnalyticsEvent,
  FavoritePlanItem,
  OutfitPlan,
  Plan,
  PlanContract,
  PlanSafetyRules,
  ShareLink,
  UserProfile,
} from "../types/domain";

describe("domain types", () => {
  it("exposes MVP data contracts for plans, profiles, sharing, and analytics", () => {
    expectTypeOf<UserProfile>().toHaveProperty("privacyConsent").toEqualTypeOf<boolean>();
    expectTypeOf<Plan>().toHaveProperty("mainVariant");
    expectTypeOf<Plan>().toHaveProperty("alternativeVariants");
    expectTypeOf<ShareLink>().toHaveProperty("publicSnapshot");
    expectTypeOf<FavoritePlanItem>().toHaveProperty("favorite");
    expectTypeOf<FavoritePlanItem>().toHaveProperty("plan").toEqualTypeOf<Plan>();
    expectTypeOf<AnalyticsEvent>().toHaveProperty("name");
    expectTypeOf<PlanContract>().toHaveProperty("mainVariant");
    expectTypeOf<OutfitPlan>()
      .toHaveProperty("referenceImageUrl")
      .toEqualTypeOf<string | undefined>();
    expectTypeOf<AIPlanInputContext>().toHaveProperty("placeAvailability");
    expectTypeOf<PlanSafetyRules>().toHaveProperty("avoidUserOutfitTaboo").toEqualTypeOf<boolean>();
  });
});
