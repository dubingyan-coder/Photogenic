import { readLocalJson, removeLocalValue, writeLocalJson } from "./local-storage";

const GENERATION_CONTEXT_KEY = "photogenic.generation.context";

export function getCurrentGenerationContextId() {
  const existing = readLocalJson<string | null>(GENERATION_CONTEXT_KEY, null);
  if (existing) return existing;
  const created = crypto.randomUUID();
  writeLocalJson(GENERATION_CONTEXT_KEY, created);
  return created;
}

export function clearGenerationContext() {
  removeLocalValue(GENERATION_CONTEXT_KEY);
}
