import type { Place, PlaceImage, PlaceSource } from "@/types/domain";

import { apiGet, apiPost, uploadFile } from "./api-client";
import { readLocalJson, removeLocalValue, writeLocalJson } from "./local-storage";

const SELECTED_PLACE_KEY = "photogenic.place.selected";

type ServerPlaceSource = {
  type: PlaceSource["type"];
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

type ServerPlaceSearchResponse = {
  query: string;
  candidates: ServerPlace[];
  fallback_templates: ServerPlace[];
};

export type PlaceSearchResponse = {
  query: string;
  candidates: Place[];
  fallbackTemplates: Place[];
};

export type ManualPlacePayload = {
  name: string;
  address?: string;
  city?: string;
  imageUrl?: string;
  decorationStyle?: string;
  dominantColors: string[];
  lighting?: string;
  indoorOutdoor?: Place["indoorOutdoor"];
  photoSpots: string[];
  openingHours?: string;
};

type ServerManualPlacePayload = {
  name: string;
  address?: string;
  city?: string;
  image_url?: string;
  decoration_style?: string;
  dominant_colors: string[];
  lighting?: string;
  indoor_outdoor?: Place["indoorOutdoor"];
  photo_spots: string[];
  opening_hours?: string;
};

type UploadResponse = {
  id: string;
  filename: string;
  content_type: string;
  size: number;
  url: string;
};

function fromServerSource(source: ServerPlaceSource): PlaceSource {
  return {
    type: source.type,
    provider: source.provider,
    sourceId: source.source_id ?? undefined,
    sourceUrl: source.source_url ?? undefined,
    retrievedAt: source.retrieved_at,
  };
}

function fromServerImage(image: ServerPlaceImage): PlaceImage {
  return {
    id: image.id,
    url: image.url,
    alt: image.alt,
    source: fromServerSource(image.source),
  };
}

function fromServerPlace(place: ServerPlace): Place {
  return {
    id: place.id,
    name: place.name,
    address: place.address ?? undefined,
    openingHours: place.opening_hours ?? undefined,
    city: place.city ?? undefined,
    images: place.images.map(fromServerImage),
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
    sources: place.sources.map(fromServerSource),
  };
}

function toServerManualPayload(payload: ManualPlacePayload): ServerManualPlacePayload {
  return {
    name: payload.name,
    address: payload.address,
    city: payload.city,
    image_url: payload.imageUrl,
    decoration_style: payload.decorationStyle,
    dominant_colors: payload.dominantColors,
    lighting: payload.lighting,
    indoor_outdoor: payload.indoorOutdoor,
    photo_spots: payload.photoSpots,
    opening_hours: payload.openingHours,
  };
}

export async function searchPlaces(token: string, query: string): Promise<PlaceSearchResponse> {
  const response = await apiGet<ServerPlaceSearchResponse>(
    `/places/search?query=${encodeURIComponent(query)}`,
    token,
  );
  return {
    query: response.query,
    candidates: response.candidates.map(fromServerPlace),
    fallbackTemplates: response.fallback_templates.map(fromServerPlace),
  };
}

export async function getPlace(token: string, placeId: string) {
  return fromServerPlace(
    await apiGet<ServerPlace>(`/places/${encodeURIComponent(placeId)}`, token),
  );
}

export async function listPlaceTemplates(token: string) {
  return (await apiGet<ServerPlace[]>("/places/templates", token)).map(fromServerPlace);
}

export async function createManualPlace(token: string, payload: ManualPlacePayload) {
  return fromServerPlace(
    await apiPost<ServerPlace>("/places/manual", toServerManualPayload(payload), token),
  );
}

export function uploadPlaceImage(token: string, file: File) {
  return uploadFile<UploadResponse>("/uploads/images", file, token);
}

export function saveSelectedPlace(place: Place) {
  writeLocalJson(SELECTED_PLACE_KEY, place);
}

export function readSelectedPlace() {
  return readLocalJson<Place | null>(SELECTED_PLACE_KEY, null);
}

export function clearSelectedPlace() {
  removeLocalValue(SELECTED_PLACE_KEY);
}
