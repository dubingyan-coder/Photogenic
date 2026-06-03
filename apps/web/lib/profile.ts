import type { UserProfile } from "@/types/domain";

import { apiDelete, apiGet, apiPut } from "./api-client";
import { readLocalJson, removeLocalValue, writeLocalJson } from "./local-storage";

const PROFILE_KEY = "photogenic.profile.current";

export type UserProfilePayload = Omit<UserProfile, "id" | "userId" | "createdAt" | "updatedAt">;

type ServerUserProfile = {
  id: string;
  user_id: string;
  expression: string;
  age_range: string;
  height: string;
  body_type: string;
  skin_tone: string;
  face_shape: string;
  hair_length: string;
  hair_color: string;
  daily_style: string[];
  exposure_preference: string;
  makeup_skill: string;
  outfit_avoids: string[];
  region_season: string;
  privacy_consent: boolean;
  created_at: string;
  updated_at: string;
};

type ServerUserProfilePayload = Omit<
  ServerUserProfile,
  "id" | "user_id" | "created_at" | "updated_at"
>;

export type ProfileCompletion = {
  required_total: number;
  completed_total: number;
  completion_rate: number;
  missing_fields: string[];
  can_generate_plan: boolean;
  updated_at?: string | null;
};

export function saveProfileToLocal(profile: UserProfile) {
  writeLocalJson(PROFILE_KEY, profile);
}

export function readLocalProfile() {
  return readLocalJson<UserProfile | null>(PROFILE_KEY, null);
}

export function clearLocalProfile() {
  removeLocalValue(PROFILE_KEY);
}

function fromServerProfile(profile: ServerUserProfile): UserProfile {
  return {
    id: profile.id,
    userId: profile.user_id,
    expression: profile.expression,
    ageRange: profile.age_range,
    height: profile.height,
    bodyType: profile.body_type,
    skinTone: profile.skin_tone,
    faceShape: profile.face_shape,
    hairLength: profile.hair_length,
    hairColor: profile.hair_color,
    dailyStyle: profile.daily_style,
    exposurePreference: profile.exposure_preference,
    makeupSkill: profile.makeup_skill,
    outfitAvoids: profile.outfit_avoids,
    regionSeason: profile.region_season,
    privacyConsent: profile.privacy_consent,
    createdAt: profile.created_at,
    updatedAt: profile.updated_at,
  };
}

function toServerPayload(profile: UserProfilePayload): ServerUserProfilePayload {
  return {
    expression: profile.expression,
    age_range: profile.ageRange,
    height: profile.height,
    body_type: profile.bodyType,
    skin_tone: profile.skinTone,
    face_shape: profile.faceShape,
    hair_length: profile.hairLength,
    hair_color: profile.hairColor,
    daily_style: profile.dailyStyle,
    exposure_preference: profile.exposurePreference,
    makeup_skill: profile.makeupSkill,
    outfit_avoids: profile.outfitAvoids,
    region_season: profile.regionSeason,
    privacy_consent: profile.privacyConsent,
  };
}

export async function getMyProfile(token: string) {
  return fromServerProfile(await apiGet<ServerUserProfile>("/profiles/me", token));
}

export async function saveMyProfile(token: string, payload: UserProfilePayload) {
  return fromServerProfile(
    await apiPut<ServerUserProfile>("/profiles/me", toServerPayload(payload), token),
  );
}

export function deleteMyProfile(token: string) {
  return apiDelete<{ deleted: boolean }>("/profiles/me", token);
}

export function getMyProfileCompletion(token: string) {
  return apiGet<ProfileCompletion>("/profiles/me/completion", token);
}

const REQUIRED_FIELDS: Array<keyof UserProfilePayload> = [
  "expression",
  "ageRange",
  "height",
  "bodyType",
  "skinTone",
  "faceShape",
  "hairLength",
  "hairColor",
  "dailyStyle",
  "exposurePreference",
  "makeupSkill",
  "regionSeason",
];

export function calculateProfileCompletion(profile: Partial<UserProfilePayload> | null) {
  const missingFields = REQUIRED_FIELDS.filter((field) => {
    if (!profile) return true;
    const value = profile[field];
    if (Array.isArray(value)) return value.length === 0;
    return !String(value ?? "").trim();
  });
  const completedTotal = REQUIRED_FIELDS.length - missingFields.length;
  return {
    requiredTotal: REQUIRED_FIELDS.length,
    completedTotal,
    completionRate: completedTotal / REQUIRED_FIELDS.length,
    missingFields,
    canGeneratePlan: missingFields.length === 0 && profile?.privacyConsent === true,
  };
}
