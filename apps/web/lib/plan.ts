import type {
  Checklist,
  ChecklistItem,
  Favorite,
  FavoritePlanItem,
  HairPlan,
  MakeupPlan,
  OutfitPlan,
  Place,
  Plan,
  PlanVariant,
  PosePlan,
  PublicPlanSnapshot,
  SessionWardrobeItem,
  ShareLink,
  ShootingGuide,
  TutorialCard,
} from "@/types/domain";

import { apiDelete, apiGet, apiPost } from "./api-client";
import { readLocalJson, removeLocalValue, writeLocalJson } from "./local-storage";

const LAST_PLAN_KEY = "photogenic.plan.last";
const LAST_PLAN_TASK_KEY = "photogenic.plan.task.last";

type ServerTutorialCard = {
  id: string;
  title: string;
  cover_url: string;
  platform: string;
  creator_name: string;
  url: string;
};

type ServerOutfitPlan = {
  top: string;
  bottom: string;
  shoes: string;
  bag: string;
  accessories: string[];
  colors: string[];
  alternatives: string[];
  avoid_notes: string[];
  purchase_suggestions: string[];
  reference_image_url?: string | null;
};

type ServerMakeupPlan = {
  style: string;
  steps: string[];
  reference_image_url?: string | null;
  tutorials: ServerTutorialCard[];
};

type ServerHairPlan = {
  style: string;
  change_suggestions: string[];
  accessories: string[];
  reference_image_url?: string | null;
  tutorials: ServerTutorialCard[];
};

type ServerPosePlan = {
  id: string;
  camera_position: string;
  action: string;
  hands_and_feet: string;
  expression: string;
  gaze: string;
  composition: string;
  reference_image_url?: string | null;
};

type ServerShootingGuide = {
  lens: string;
  orientation: string;
  distance: string;
  angle: string;
  burst_advice: string;
  directing_tips: string[];
  clutter_avoidance_tips: string[];
};

type ServerPlanVariant = {
  id: string;
  title: string;
  style_summary: string;
  outfit: ServerOutfitPlan;
  makeup: ServerMakeupPlan;
  hair: ServerHairPlan;
  poses: ServerPosePlan[];
  shooting_guide: ServerShootingGuide;
};

type ServerChecklistItem = {
  id: string;
  label: string;
  category: ChecklistItem["category"];
  checked?: boolean;
};

type ServerChecklist = {
  items: ServerChecklistItem[];
};

type ServerPlaceSource = {
  type: "poi" | "place_image" | "user_upload" | "template";
  provider: string;
  source_id?: string | null;
  source_url?: string | null;
  retrieved_at: string;
};

type ServerPlaceImage = {
  id: string;
  url: string;
  alt: string;
  source: ServerPlaceSource;
};

type ServerPlace = {
  id: string;
  name: string;
  address?: string | null;
  opening_hours?: string | null;
  city?: string | null;
  images: ServerPlaceImage[];
  decoration_style?: string | null;
  dominant_colors: string[];
  lighting?: string | null;
  indoor_outdoor?: Place["indoorOutdoor"] | null;
  photo_spots: string[];
  review_summary?: string | null;
  best_photo_time?: string | null;
  average_spend?: string | null;
  crowd_level?: string | null;
  style_summary?: string | null;
  sources: ServerPlaceSource[];
};

type ServerPhotoGoal = {
  presets: string[];
  custom_text?: string | null;
};

type ServerSessionWardrobeItem = {
  id: string;
  category: SessionWardrobeItem["category"];
  name: string;
  color?: string | null;
  is_custom: boolean;
};

type ServerPlan = {
  id: string;
  user_id: string;
  title: string;
  place: ServerPlace;
  photo_goal: ServerPhotoGoal;
  wardrobe_items: ServerSessionWardrobeItem[];
  summary: string;
  main_variant: ServerPlanVariant;
  alternative_variants: ServerPlanVariant[];
  checklist: ServerChecklist;
  version: number;
  created_at: string;
  updated_at: string;
};

type ServerFavorite = {
  id: string;
  user_id: string;
  plan_id: string;
  created_at: string;
};

type ServerPlanListResponse = {
  plans: ServerPlan[];
};

type ServerPlanDeleteResponse = {
  deleted: boolean;
  plan_id: string;
};

type ServerPlanFavoriteResponse = {
  favorite: ServerFavorite;
  plan: ServerPlan;
};

type ServerPlanFavoriteDeleteResponse = {
  deleted: boolean;
  plan_id: string;
};

type ServerFavoritePlanItem = {
  favorite: ServerFavorite;
  plan: ServerPlan;
};

type ServerFavoritePlanListResponse = {
  items: ServerFavoritePlanItem[];
};

type ServerPublicPlanSnapshot = Omit<ServerPlan, "user_id">;

type ServerShareLink = {
  id: string;
  plan_id: string;
  token: string;
  public_snapshot: ServerPublicPlanSnapshot;
  created_at: string;
  expires_at?: string | null;
};

type ServerPlanGenerationTask = {
  id: string;
  status: "queued" | "running" | "succeeded" | "failed";
  attempts: number;
  plan?: ServerPlan | null;
  fallback_used: boolean;
  warnings: string[];
  error?: string | null;
};

export type PlanGenerationTask = {
  id: string;
  status: ServerPlanGenerationTask["status"];
  attempts: number;
  plan?: Plan | null;
  fallbackUsed: boolean;
  warnings: string[];
  error?: string | null;
};

export type PlanAdjustmentPreset =
  | "change_style"
  | "use_owned_items"
  | "reduce_exposure"
  | "increase_slimming"
  | "simplify_makeup"
  | "intensify_makeup"
  | "switch_to_pants"
  | "switch_to_skirt"
  | "change_hair"
  | "add_sweetness"
  | "add_coolness"
  | "cold_weather"
  | "hot_weather"
  | "avoid_taboo";

type ServerPlanAdjustResponse = {
  plan: ServerPlan;
  applied_summary: string;
  adjustment_count: number;
  taboo_hits: string[];
  warnings: string[];
};

type ServerChecklistExportResponse = {
  plan_id: string;
  filename: string;
  text: string;
};

type ServerShareCreateResponse = {
  share_link: ServerShareLink;
};

type ServerPublicShareResponse = {
  token: string;
  public_snapshot: ServerPublicPlanSnapshot;
};

export type PlanAdjustResponse = {
  plan: Plan;
  appliedSummary: string;
  adjustmentCount: number;
  tabooHits: string[];
  warnings: string[];
};

export type ChecklistExportResponse = {
  planId: string;
  filename: string;
  text: string;
};

export type PublicShareResponse = {
  token: string;
  publicSnapshot: PublicPlanSnapshot;
};

export type PlanDeleteResponse = {
  deleted: boolean;
  planId: string;
};

export type PlanFavoriteResponse = {
  favorite: Favorite;
  plan: Plan;
};

export type PlanFavoriteDeleteResponse = {
  deleted: boolean;
  planId: string;
};

function fromServerTutorial(card: ServerTutorialCard): TutorialCard {
  return {
    id: card.id,
    title: card.title,
    coverUrl: card.cover_url,
    platform: card.platform,
    creatorName: card.creator_name,
    url: card.url,
  };
}

function fromServerOutfit(outfit: ServerOutfitPlan): OutfitPlan {
  return {
    top: outfit.top,
    bottom: outfit.bottom,
    shoes: outfit.shoes,
    bag: outfit.bag,
    accessories: outfit.accessories,
    colors: outfit.colors,
    alternatives: outfit.alternatives,
    avoidNotes: outfit.avoid_notes,
    purchaseSuggestions: outfit.purchase_suggestions,
    referenceImageUrl: outfit.reference_image_url ?? undefined,
  };
}

function fromServerMakeup(makeup: ServerMakeupPlan): MakeupPlan {
  return {
    style: makeup.style,
    steps: makeup.steps,
    referenceImageUrl: makeup.reference_image_url ?? undefined,
    tutorials: makeup.tutorials.map(fromServerTutorial),
  };
}

function fromServerHair(hair: ServerHairPlan): HairPlan {
  return {
    style: hair.style,
    changeSuggestions: hair.change_suggestions,
    accessories: hair.accessories,
    referenceImageUrl: hair.reference_image_url ?? undefined,
    tutorials: hair.tutorials.map(fromServerTutorial),
  };
}

function fromServerPose(pose: ServerPosePlan): PosePlan {
  return {
    id: pose.id,
    cameraPosition: pose.camera_position,
    action: pose.action,
    handsAndFeet: pose.hands_and_feet,
    expression: pose.expression,
    gaze: pose.gaze,
    composition: pose.composition,
    referenceImageUrl: pose.reference_image_url ?? undefined,
  };
}

function fromServerShootingGuide(guide: ServerShootingGuide): ShootingGuide {
  return {
    lens: guide.lens,
    orientation: guide.orientation,
    distance: guide.distance,
    angle: guide.angle,
    burstAdvice: guide.burst_advice,
    directingTips: guide.directing_tips,
    clutterAvoidanceTips: guide.clutter_avoidance_tips,
  };
}

function fromServerVariant(variant: ServerPlanVariant): PlanVariant {
  return {
    id: variant.id,
    title: variant.title,
    styleSummary: variant.style_summary,
    outfit: fromServerOutfit(variant.outfit),
    makeup: fromServerMakeup(variant.makeup),
    hair: fromServerHair(variant.hair),
    poses: variant.poses.map(fromServerPose),
    shootingGuide: fromServerShootingGuide(variant.shooting_guide),
  };
}

function fromServerChecklist(checklist: ServerChecklist): Checklist {
  return {
    items: checklist.items.map((item) => ({
      id: item.id,
      label: item.label,
      category: item.category,
      checked: item.checked,
    })),
  };
}

function fromServerPlace(place: ServerPlace): Place {
  return {
    id: place.id,
    name: place.name,
    address: place.address ?? undefined,
    openingHours: place.opening_hours ?? undefined,
    city: place.city ?? undefined,
    images: place.images.map((image) => ({
      id: image.id,
      url: image.url,
      alt: image.alt,
      source: {
        type: image.source.type,
        provider: image.source.provider,
        sourceId: image.source.source_id ?? undefined,
        sourceUrl: image.source.source_url ?? undefined,
        retrievedAt: image.source.retrieved_at,
      },
    })),
    decorationStyle: place.decoration_style ?? undefined,
    dominantColors: place.dominant_colors,
    lighting: place.lighting ?? undefined,
    indoorOutdoor: place.indoor_outdoor ?? undefined,
    photoSpots: place.photo_spots,
    reviewSummary: place.review_summary ?? undefined,
    bestPhotoTime: place.best_photo_time ?? undefined,
    averageSpend: place.average_spend ?? undefined,
    crowdLevel: place.crowd_level ?? undefined,
    styleSummary: place.style_summary ?? undefined,
    sources: place.sources.map((source) => ({
      type: source.type,
      provider: source.provider,
      sourceId: source.source_id ?? undefined,
      sourceUrl: source.source_url ?? undefined,
      retrievedAt: source.retrieved_at,
    })),
  };
}

function toServerPlace(place: Place): ServerPlace {
  return {
    id: place.id,
    name: place.name,
    address: place.address,
    opening_hours: place.openingHours,
    city: place.city,
    images: place.images.map((image) => ({
      id: image.id,
      url: image.url,
      alt: image.alt,
      source: {
        type: image.source.type,
        provider: image.source.provider,
        source_id: image.source.sourceId,
        source_url: image.source.sourceUrl,
        retrieved_at: image.source.retrievedAt,
      },
    })),
    decoration_style: place.decorationStyle,
    dominant_colors: place.dominantColors,
    lighting: place.lighting,
    indoor_outdoor: place.indoorOutdoor,
    photo_spots: place.photoSpots,
    review_summary: place.reviewSummary,
    best_photo_time: place.bestPhotoTime,
    average_spend: place.averageSpend,
    crowd_level: place.crowdLevel,
    style_summary: place.styleSummary,
    sources: place.sources.map((source) => ({
      type: source.type,
      provider: source.provider,
      source_id: source.sourceId,
      source_url: source.sourceUrl,
      retrieved_at: source.retrievedAt,
    })),
  };
}

function fromServerPlan(plan: ServerPlan): Plan {
  return {
    id: plan.id,
    userId: plan.user_id,
    title: plan.title,
    place: fromServerPlace(plan.place),
    photoGoal: {
      presets: plan.photo_goal.presets,
      customText: plan.photo_goal.custom_text ?? undefined,
    },
    wardrobeItems: plan.wardrobe_items.map((item) => ({
      id: item.id,
      category: item.category,
      name: item.name,
      color: item.color ?? undefined,
      isCustom: item.is_custom,
    })),
    summary: plan.summary,
    mainVariant: fromServerVariant(plan.main_variant),
    alternativeVariants: plan.alternative_variants.map(fromServerVariant),
    checklist: fromServerChecklist(plan.checklist),
    version: plan.version,
    createdAt: plan.created_at,
    updatedAt: plan.updated_at,
  };
}

function fromServerFavorite(favorite: ServerFavorite): Favorite {
  return {
    id: favorite.id,
    userId: favorite.user_id,
    planId: favorite.plan_id,
    createdAt: favorite.created_at,
  };
}

function fromServerFavoritePlanItem(item: ServerFavoritePlanItem): FavoritePlanItem {
  return {
    favorite: fromServerFavorite(item.favorite),
    plan: fromServerPlan(item.plan),
  };
}

function fromServerPublicSnapshot(snapshot: ServerPublicPlanSnapshot): PublicPlanSnapshot {
  return {
    id: snapshot.id,
    title: snapshot.title,
    place: fromServerPlace(snapshot.place),
    photoGoal: {
      presets: snapshot.photo_goal.presets,
      customText: snapshot.photo_goal.custom_text ?? undefined,
    },
    wardrobeItems: snapshot.wardrobe_items.map((item) => ({
      id: item.id,
      category: item.category,
      name: item.name,
      color: item.color ?? undefined,
      isCustom: item.is_custom,
    })),
    summary: snapshot.summary,
    mainVariant: fromServerVariant(snapshot.main_variant),
    alternativeVariants: snapshot.alternative_variants.map(fromServerVariant),
    checklist: fromServerChecklist(snapshot.checklist),
    version: snapshot.version,
    createdAt: snapshot.created_at,
    updatedAt: snapshot.updated_at,
  };
}

function fromServerShareLink(shareLink: ServerShareLink): ShareLink {
  return {
    id: shareLink.id,
    planId: shareLink.plan_id,
    token: shareLink.token,
    publicSnapshot: fromServerPublicSnapshot(shareLink.public_snapshot),
    createdAt: shareLink.created_at,
    expiresAt: shareLink.expires_at ?? undefined,
  };
}

function fromServerTask(task: ServerPlanGenerationTask): PlanGenerationTask {
  return {
    id: task.id,
    status: task.status,
    attempts: task.attempts,
    plan: task.plan ? fromServerPlan(task.plan) : null,
    fallbackUsed: task.fallback_used,
    warnings: task.warnings,
    error: task.error,
  };
}

export async function createPlanGenerationTask(
  token: string,
  payload: { contextId: string; place: Place; simulateImageFailure?: boolean },
) {
  const task = fromServerTask(
    await apiPost<ServerPlanGenerationTask>(
      "/plans/generation-tasks",
      {
        context_id: payload.contextId,
        place: toServerPlace(payload.place),
        simulate_image_failure: payload.simulateImageFailure ?? false,
      },
      token,
    ),
  );
  saveLastPlanTask(task);
  if (task.plan) saveLastPlan(task.plan);
  return task;
}

export async function retryPlanGenerationTask(
  token: string,
  taskId: string,
  payload: { simulateImageFailure?: boolean } = {},
) {
  const task = fromServerTask(
    await apiPost<ServerPlanGenerationTask>(
      `/plans/generation-tasks/${encodeURIComponent(taskId)}/retry`,
      { simulate_image_failure: payload.simulateImageFailure ?? false },
      token,
    ),
  );
  saveLastPlanTask(task);
  if (task.plan) saveLastPlan(task.plan);
  return task;
}

export async function getPlan(token: string, planId: string) {
  const plan = fromServerPlan(
    await apiGet<ServerPlan>(`/plans/${encodeURIComponent(planId)}`, token),
  );
  saveLastPlan(plan);
  return plan;
}

export async function listHistoryPlans(token: string) {
  const response = await apiGet<ServerPlanListResponse>("/plans", token);
  return response.plans.map(fromServerPlan);
}

export async function deleteHistoryPlan(
  token: string,
  planId: string,
): Promise<PlanDeleteResponse> {
  const response = await apiDelete<ServerPlanDeleteResponse>(
    `/plans/${encodeURIComponent(planId)}`,
    token,
  );
  return {
    deleted: response.deleted,
    planId: response.plan_id,
  };
}

export async function favoritePlan(token: string, planId: string): Promise<PlanFavoriteResponse> {
  const response = await apiPost<ServerPlanFavoriteResponse>(
    `/plans/${encodeURIComponent(planId)}/favorite`,
    undefined,
    token,
  );
  return {
    favorite: fromServerFavorite(response.favorite),
    plan: fromServerPlan(response.plan),
  };
}

export async function unfavoritePlan(
  token: string,
  planId: string,
): Promise<PlanFavoriteDeleteResponse> {
  const response = await apiDelete<ServerPlanFavoriteDeleteResponse>(
    `/plans/${encodeURIComponent(planId)}/favorite`,
    token,
  );
  return {
    deleted: response.deleted,
    planId: response.plan_id,
  };
}

export async function listFavoritePlans(token: string) {
  const response = await apiGet<ServerFavoritePlanListResponse>("/plans/favorites", token);
  return response.items.map(fromServerFavoritePlanItem);
}

export async function adjustPlan(
  token: string,
  planId: string,
  payload: { preset?: PlanAdjustmentPreset; instruction?: string },
) {
  const response = await apiPost<ServerPlanAdjustResponse>(
    `/plans/${encodeURIComponent(planId)}/adjust`,
    {
      preset: payload.preset,
      instruction: payload.instruction,
    },
    token,
  );
  const adjusted = {
    plan: fromServerPlan(response.plan),
    appliedSummary: response.applied_summary,
    adjustmentCount: response.adjustment_count,
    tabooHits: response.taboo_hits,
    warnings: response.warnings,
  };
  saveLastPlan(adjusted.plan);
  return adjusted;
}

export async function exportPlanChecklist(
  token: string,
  planId: string,
): Promise<ChecklistExportResponse> {
  const response = await apiPost<ServerChecklistExportResponse>(
    `/plans/${encodeURIComponent(planId)}/checklist/export`,
    undefined,
    token,
  );
  return {
    planId: response.plan_id,
    filename: response.filename,
    text: response.text,
  };
}

export async function createPlanShareLink(token: string, planId: string) {
  const response = await apiPost<ServerShareCreateResponse>(
    `/plans/${encodeURIComponent(planId)}/share-links`,
    undefined,
    token,
  );
  return fromServerShareLink(response.share_link);
}

export async function getPublicPlanShare(token: string): Promise<PublicShareResponse> {
  const response = await apiGet<ServerPublicShareResponse>(
    `/plans/share-links/${encodeURIComponent(token)}`,
  );
  return {
    token: response.token,
    publicSnapshot: fromServerPublicSnapshot(response.public_snapshot),
  };
}

export function saveLastPlan(plan: Plan) {
  writeLocalJson(LAST_PLAN_KEY, plan);
}

export function readLastPlan() {
  return readLocalJson<Plan | null>(LAST_PLAN_KEY, null);
}

export function clearLastPlan() {
  removeLocalValue(LAST_PLAN_KEY);
}

export function saveLastPlanTask(task: PlanGenerationTask) {
  writeLocalJson(LAST_PLAN_TASK_KEY, task);
}

export function readLastPlanTask() {
  return readLocalJson<PlanGenerationTask | null>(LAST_PLAN_TASK_KEY, null);
}
