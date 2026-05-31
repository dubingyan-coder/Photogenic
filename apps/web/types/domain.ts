export type UserProfile = {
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
};

export type Place = {
  id: string;
  name: string;
  address?: string;
  openingHours?: string;
  images: string[];
  styleSummary?: string;
};

export type PhotoGoal = {
  presets: string[];
  customText?: string;
};

export type ChecklistItem = {
  id: string;
  label: string;
  category: string;
  checked?: boolean;
};

export type Plan = {
  id: string;
  title: string;
  place: Place;
  summary: string;
  checklist: ChecklistItem[];
  createdAt: string;
};
