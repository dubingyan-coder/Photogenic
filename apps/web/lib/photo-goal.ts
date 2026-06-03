import type { PhotoGoal } from "@/types/domain";

import { apiGet, apiPut } from "./api-client";
import { getCurrentGenerationContextId } from "./generation-context";
import { readLocalJson, removeLocalValue, writeLocalJson } from "./local-storage";

const PHOTO_GOAL_KEY = "photogenic.photo-goal.context";

export type PhotoGoalPreset = {
  id: string;
  label: string;
  description: string;
};

type ServerPhotoGoalPresetResponse = {
  presets: PhotoGoalPreset[];
};

type ServerSessionPhotoGoal = {
  context_id: string;
  goal: {
    presets: string[];
    custom_text?: string | null;
  };
};

export type SessionPhotoGoal = {
  contextId: string;
  goal: PhotoGoal;
};

function fromServerSession(session: ServerSessionPhotoGoal): SessionPhotoGoal {
  return {
    contextId: session.context_id,
    goal: {
      presets: session.goal.presets,
      customText: session.goal.custom_text ?? undefined,
    },
  };
}

export function getCurrentPhotoGoalContextId() {
  const existing = readLocalJson<string | null>(PHOTO_GOAL_KEY, null);
  if (existing) return existing;
  const contextId = getCurrentGenerationContextId();
  writeLocalJson(PHOTO_GOAL_KEY, contextId);
  return contextId;
}

export function savePhotoGoalToLocal(session: SessionPhotoGoal) {
  writeLocalJson(`${PHOTO_GOAL_KEY}.${session.contextId}`, session);
}

export function readPhotoGoalFromLocal(contextId: string) {
  return readLocalJson<SessionPhotoGoal | null>(`${PHOTO_GOAL_KEY}.${contextId}`, null);
}

export function clearPhotoGoalContext() {
  const contextId = readLocalJson<string | null>(PHOTO_GOAL_KEY, null);
  if (contextId) removeLocalValue(`${PHOTO_GOAL_KEY}.${contextId}`);
  removeLocalValue(PHOTO_GOAL_KEY);
}

export async function getPhotoGoalPresets(token: string) {
  return (await apiGet<ServerPhotoGoalPresetResponse>("/photo-goals/presets", token)).presets;
}

export async function saveSessionPhotoGoal(
  token: string,
  payload: { contextId: string; presets: string[]; customText?: string },
) {
  return fromServerSession(
    await apiPut<ServerSessionPhotoGoal>(
      "/photo-goals/sessions",
      {
        context_id: payload.contextId,
        presets: payload.presets,
        custom_text: payload.customText,
      },
      token,
    ),
  );
}

export async function getSessionPhotoGoal(token: string, contextId: string) {
  return fromServerSession(
    await apiGet<ServerSessionPhotoGoal>(`/photo-goals/sessions/${contextId}`, token),
  );
}
