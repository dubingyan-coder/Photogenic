import type { SessionWardrobeItem } from "@/types/domain";

import { apiGet, apiPut } from "./api-client";
import { clearGenerationContext, getCurrentGenerationContextId } from "./generation-context";
import { readLocalJson, removeLocalValue, writeLocalJson } from "./local-storage";

const WARDROBE_CONTEXT_KEY = "photogenic.wardrobe.context";

export type WardrobeCategory = SessionWardrobeItem["category"];

export type WardrobeOption = {
  id: string;
  category: WardrobeCategory;
  name: string;
  colors: string[];
};

type ServerWardrobeOption = {
  id: string;
  category: WardrobeCategory;
  name: string;
  colors: string[];
};

type ServerWardrobeCatalog = {
  categories: Record<WardrobeCategory, ServerWardrobeOption[]>;
  colors: string[];
};

type ServerSessionWardrobe = {
  context_id: string;
  items: SessionWardrobeItem[];
  skipped: boolean;
};

export type WardrobeCatalog = {
  categories: Record<WardrobeCategory, WardrobeOption[]>;
  colors: string[];
};

export type SessionWardrobe = {
  contextId: string;
  items: SessionWardrobeItem[];
  skipped: boolean;
};

function fromServerSession(session: ServerSessionWardrobe): SessionWardrobe {
  return {
    contextId: session.context_id,
    items: session.items,
    skipped: session.skipped,
  };
}

export function getCurrentWardrobeContextId() {
  const existing = readLocalJson<string | null>(WARDROBE_CONTEXT_KEY, null);
  if (existing) return existing;
  const contextId = getCurrentGenerationContextId();
  writeLocalJson(WARDROBE_CONTEXT_KEY, contextId);
  return contextId;
}

export function saveSessionWardrobeToLocal(session: SessionWardrobe) {
  writeLocalJson(`${WARDROBE_CONTEXT_KEY}.${session.contextId}`, session);
}

export function readSessionWardrobeFromLocal(contextId: string) {
  return readLocalJson<SessionWardrobe | null>(`${WARDROBE_CONTEXT_KEY}.${contextId}`, null);
}

export function clearWardrobeContext() {
  const contextId = readLocalJson<string | null>(WARDROBE_CONTEXT_KEY, null);
  if (contextId) removeLocalValue(`${WARDROBE_CONTEXT_KEY}.${contextId}`);
  removeLocalValue(WARDROBE_CONTEXT_KEY);
  clearGenerationContext();
}

export async function getWardrobeCatalog(token: string): Promise<WardrobeCatalog> {
  const response = await apiGet<ServerWardrobeCatalog>("/wardrobe/catalog", token);
  return response;
}

export async function saveSessionWardrobe(
  token: string,
  payload: { contextId: string; items: SessionWardrobeItem[]; skipped?: boolean },
) {
  const response = await apiPut<ServerSessionWardrobe>(
    "/wardrobe/sessions",
    {
      context_id: payload.contextId,
      items: payload.items,
      skipped: payload.skipped ?? false,
    },
    token,
  );
  return fromServerSession(response);
}

export async function getSessionWardrobe(token: string, contextId: string) {
  return fromServerSession(
    await apiGet<ServerSessionWardrobe>(`/wardrobe/sessions/${contextId}`, token),
  );
}
