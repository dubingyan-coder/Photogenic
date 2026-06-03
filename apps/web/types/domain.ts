export type LoginMethod = "phone" | "email";

export type AccountStatus = "active" | "disabled";

export type User = {
  id: string;
  loginMethods: LoginMethod[];
  phone?: string;
  email?: string;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
};

export type UserProfile = {
  id: string;
  userId: string;
  expression: string;
  ageRange: string;
  height: string;
  bodyType: string;
  skinTone: string;
  faceShape: string;
  hairLength: string;
  hairColor: string;
  dailyStyle: string[];
  exposurePreference: string;
  makeupSkill: string;
  outfitAvoids: string[];
  regionSeason: string;
  privacyConsent: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PlaceSourceType = "poi" | "place_image" | "user_upload" | "template";

export type PlaceSource = {
  type: PlaceSourceType;
  provider: string;
  sourceId?: string;
  sourceUrl?: string;
  retrievedAt: string;
};

export type PlaceImage = {
  id: string;
  url: string;
  alt: string;
  source: PlaceSource;
};

export type Place = {
  id: string;
  name: string;
  address?: string;
  openingHours?: string;
  city?: string;
  images: PlaceImage[];
  decorationStyle?: string;
  dominantColors: string[];
  lighting?: string;
  indoorOutdoor?: "indoor" | "outdoor" | "mixed";
  photoSpots: string[];
  reviewSummary?: string;
  bestPhotoTime?: string;
  averageSpend?: string;
  crowdLevel?: string;
  styleSummary?: string;
  sources: PlaceSource[];
};

export type PhotoGoal = {
  presets: string[];
  customText?: string;
};

export type SessionWardrobeItem = {
  id: string;
  category: "top" | "bottom" | "shoes" | "bag" | "accessory" | "outerwear" | "custom";
  name: string;
  color?: string;
  isCustom: boolean;
};

export type TutorialCard = {
  id: string;
  title: string;
  coverUrl: string;
  platform: string;
  creatorName: string;
  url: string;
};

export type OutfitPlan = {
  top: string;
  bottom: string;
  shoes: string;
  bag: string;
  accessories: string[];
  colors: string[];
  alternatives: string[];
  avoidNotes: string[];
  purchaseSuggestions: string[];
  referenceImageUrl?: string;
};

export type MakeupPlan = {
  style: string;
  steps: string[];
  referenceImageUrl?: string;
  tutorials: TutorialCard[];
};

export type HairPlan = {
  style: string;
  changeSuggestions: string[];
  accessories: string[];
  referenceImageUrl?: string;
  tutorials: TutorialCard[];
};

export type PosePlan = {
  id: string;
  cameraPosition: string;
  action: string;
  handsAndFeet: string;
  expression: string;
  gaze: string;
  composition: string;
  referenceImageUrl?: string;
};

export type ShootingGuide = {
  lens: string;
  orientation: string;
  distance: string;
  angle: string;
  burstAdvice: string;
  directingTips: string[];
  clutterAvoidanceTips: string[];
};

export type ChecklistCategory =
  | "clothes"
  | "shoes_bags_accessories"
  | "makeup"
  | "hair"
  | "props"
  | "booking"
  | "pre_trip";

export type ChecklistItem = {
  id: string;
  label: string;
  category: ChecklistCategory;
  checked?: boolean;
};

export type Checklist = {
  items: ChecklistItem[];
};

export type PlanVariant = {
  id: string;
  title: string;
  styleSummary: string;
  outfit: OutfitPlan;
  makeup: MakeupPlan;
  hair: HairPlan;
  poses: PosePlan[];
  shootingGuide: ShootingGuide;
};

export type Plan = {
  id: string;
  userId: string;
  title: string;
  place: Place;
  photoGoal: PhotoGoal;
  wardrobeItems: SessionWardrobeItem[];
  summary: string;
  mainVariant: PlanVariant;
  alternativeVariants: PlanVariant[];
  checklist: Checklist;
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type PlaceAvailabilityContext = {
  indoorOutdoor?: Place["indoorOutdoor"];
  lighting?: string;
  photoSpots: string[];
  openingHours?: string;
  bestPhotoTime?: string;
  crowdLevel?: string;
};

export type AIPlanInputContext = {
  userProfile: UserProfile;
  place: Place;
  wardrobeItems: SessionWardrobeItem[];
  photoGoal: PhotoGoal;
  outfitAvoids: string[];
  exposurePreference: string;
  regionSeason: string;
  placeAvailability: PlaceAvailabilityContext;
};

export type PlanContract = {
  title: string;
  summary: string;
  mainVariant: PlanVariant;
  alternativeVariants: PlanVariant[];
  checklist: Checklist;
};

export type PlanSafetyRules = {
  disallowOverExposureOrVulgarity: boolean;
  disallowMedicalAdvice: boolean;
  disallowCosmeticSurgeryAdvice: boolean;
  disallowBodyModificationAdvice: boolean;
  avoidUserOutfitTaboo: boolean;
};

export type Favorite = {
  id: string;
  userId: string;
  planId: string;
  createdAt: string;
};

export type FavoritePlanItem = {
  favorite: Favorite;
  plan: Plan;
};

export type PublicPlanSnapshot = Omit<Plan, "userId">;

export type ShareLink = {
  id: string;
  planId: string;
  token: string;
  publicSnapshot: PublicPlanSnapshot;
  createdAt: string;
  expiresAt?: string;
};

export type AnalyticsEventName =
  | "page_view"
  | "button_click"
  | "login_success"
  | "login_failure"
  | "verification_code_requested"
  | "profile_started"
  | "profile_completed"
  | "place_input"
  | "place_resolved"
  | "place_failed"
  | "wardrobe_completed"
  | "photo_goal_completed"
  | "plan_generation_started"
  | "plan_generation_succeeded"
  | "plan_generation_failed"
  | "plan_viewed"
  | "plan_adjusted"
  | "plan_satisfaction_submitted"
  | "plan_favorited"
  | "checklist_exported"
  | "share_link_created"
  | "share_link_opened";

export type AnalyticsEvent = {
  id: string;
  userId?: string;
  name: AnalyticsEventName;
  properties: Record<string, string | number | boolean | null>;
  occurredAt: string;
};
