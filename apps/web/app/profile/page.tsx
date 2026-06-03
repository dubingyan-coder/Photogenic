"use client";

import { CheckCircle2, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { SelectableChip } from "@/components/ui/selectable-chip";
import { ApiClientError } from "@/lib/api-client";
import { readSession } from "@/lib/auth";
import { trackEvent, trackPageView } from "@/lib/analytics";
import {
  calculateProfileCompletion,
  clearLocalProfile,
  deleteMyProfile,
  getMyProfile,
  readLocalProfile,
  saveMyProfile,
  saveProfileToLocal,
  type UserProfilePayload,
} from "@/lib/profile";

const defaultProfile: UserProfilePayload = {
  expression: "",
  ageRange: "",
  height: "",
  bodyType: "",
  skinTone: "",
  faceShape: "",
  hairLength: "",
  hairColor: "",
  dailyStyle: [],
  exposurePreference: "",
  makeupSkill: "",
  outfitAvoids: [],
  regionSeason: "",
  privacyConsent: false,
};

const expressionOptions = ["自然女性化", "中性利落", "甜酷混合", "成熟优雅"];
const ageOptions = ["18-24", "25-30", "31-35", "35+"];
const bodyOptions = ["纤细", "匀称", "微胖", "梨形", "苹果形"];
const skinToneOptions = ["冷白", "中性一白", "暖黄", "小麦色", "深肤色"];
const faceOptions = ["鹅蛋脸", "圆脸", "方圆脸", "长脸", "菱形脸"];
const hairLengthOptions = ["短发", "锁骨发", "中长发", "长发"];
const hairColorOptions = ["黑色", "黑茶色", "冷棕色", "暖棕色", "浅发色"];
const styleOptions = ["简洁", "松弛", "甜美", "复古", "通勤", "酷感", "法式", "运动休闲"];
const exposureOptions = ["低露肤", "适中", "可接受局部露肤"];
const makeupOptions = ["新手", "日常熟练", "进阶熟练"];
const avoidOptions = ["荧光色", "高饱和大红", "紧身短裙", "厚底鞋", "夸张配饰", "无袖上衣"];

const missingFieldLabels: Record<string, string> = {
  expression: "表达倾向",
  ageRange: "年龄段",
  height: "身高",
  bodyType: "体型",
  skinTone: "肤色",
  faceShape: "脸型",
  hairLength: "发长",
  hairColor: "发色",
  dailyStyle: "日常风格",
  exposurePreference: "露肤接受度",
  makeupSkill: "妆容熟练度",
  regionSeason: "季节地域",
};

function ChipGroup({
  label,
  options,
  value,
  onSelect,
}: {
  label: string;
  options: string[];
  value: string;
  onSelect: (value: string) => void;
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium">{label}</h3>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <SelectableChip key={option} selected={value === option} onClick={() => onSelect(option)}>
            {option}
          </SelectableChip>
        ))}
      </div>
    </section>
  );
}

function MultiChipGroup({
  label,
  options,
  value,
  onToggle,
}: {
  label: string;
  options: string[];
  value: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium">{label}</h3>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <SelectableChip
            key={option}
            selected={value.includes(option)}
            onClick={() => onToggle(option)}
          >
            {option}
          </SelectableChip>
        ))}
      </div>
    </section>
  );
}

function profileToPayload(profile: {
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
}): UserProfilePayload {
  return {
    expression: profile.expression,
    ageRange: profile.ageRange,
    height: profile.height,
    bodyType: profile.bodyType,
    skinTone: profile.skinTone,
    faceShape: profile.faceShape,
    hairLength: profile.hairLength,
    hairColor: profile.hairColor,
    dailyStyle: profile.dailyStyle,
    exposurePreference: profile.exposurePreference,
    makeupSkill: profile.makeupSkill,
    outfitAvoids: profile.outfitAvoids,
    regionSeason: profile.regionSeason,
    privacyConsent: profile.privacyConsent,
  };
}

function initialProfilePayload(): UserProfilePayload {
  const localProfile = readLocalProfile();
  return localProfile ? profileToPayload(localProfile) : defaultProfile;
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfilePayload>(() => initialProfilePayload());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const completion = useMemo(() => calculateProfileCompletion(profile), [profile]);
  const percent = Math.round(completion.completionRate * 100);

  useEffect(() => {
    trackPageView("/profile");
    trackEvent("profile_started");

    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }

    getMyProfile(session.token)
      .then((remoteProfile) => {
        saveProfileToLocal(remoteProfile);
        setProfile(profileToPayload(remoteProfile));
      })
      .catch((err) => {
        if (!(err instanceof ApiClientError) || err.code !== "profile_not_found") {
          setError(err instanceof ApiClientError ? err.message : "个人档案读取失败，请稍后再试");
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  function updateField<K extends keyof UserProfilePayload>(field: K, value: UserProfilePayload[K]) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  function toggleList(field: "dailyStyle" | "outfitAvoids", item: string) {
    setProfile((current) => {
      const exists = current[field].includes(item);
      return {
        ...current,
        [field]: exists
          ? current[field].filter((value) => value !== item)
          : [...current[field], item],
      };
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }
    if (!profile.privacyConsent) {
      setError("保存个人档案前需要先勾选隐私授权确认。");
      return;
    }

    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const saved = await saveMyProfile(session.token, profile);
      saveProfileToLocal(saved);
      trackEvent("profile_completed", {
        completion_rate: Math.round(calculateProfileCompletion(saved).completionRate * 100),
      });
      setSuccess("个人档案已保存，后续生成方案会优先使用这些偏好。");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "个人档案保存失败，请稍后再试");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }

    setError("");
    setSuccess("");
    setDeleting(true);
    try {
      await deleteMyProfile(session.token);
      clearLocalProfile();
      setProfile(defaultProfile);
      setSuccess("个人档案已删除，后续推荐不会再使用已删除档案。");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "个人档案删除失败，请稍后再试");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#fafafa] px-4 py-6 text-[#171717] lg:px-8">
      <div className="mx-auto grid w-full max-w-7xl gap-5 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <Card className="p-5">
            <p className="text-sm font-medium text-[#4f46e5]">T8 个人档案</p>
            <h1 className="mt-2 text-2xl font-semibold">让推荐更贴近你</h1>
            <p className="mt-3 text-sm leading-6 text-[#525252]">
              只保存生成出片方案所需的信息。你可以随时编辑或删除档案。
            </p>
            <div className="mt-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">完成度</span>
                <span>{percent}%</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-[#e5e5e5]">
                <div className="h-2 rounded-full bg-[#16a34a]" style={{ width: `${percent}%` }} />
              </div>
              {!completion.canGeneratePlan ? (
                <p className="mt-3 text-sm leading-6 text-[#737373]">
                  还缺少：
                  {completion.missingFields
                    .map((field) => missingFieldLabels[field] ?? field)
                    .join("、")}
                </p>
              ) : (
                <p className="mt-3 flex items-center gap-2 text-sm text-[#166534]">
                  <CheckCircle2 size={16} /> 已满足后续生成方案的档案要求
                </p>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 text-[#4f46e5]" size={18} />
              <p className="text-sm leading-6 text-[#525252]">
                隐私边界：档案仅用于生成推荐，不会出现在分享页，也不会保存与推荐无关的信息。
              </p>
            </div>
          </Card>
        </aside>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <Card className="space-y-6 p-5 lg:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold">基础偏好</h2>
                <p className="mt-1 text-sm text-[#737373]">
                  {loading ? "正在读取已有档案" : "补全关键字段后才能进入高质量生成。"}
                </p>
              </div>
              <Button asChild variant="secondary">
                <Link href="/">返回首页</Link>
              </Button>
            </div>

            {error ? <ErrorState message={error} /> : null}
            {success ? (
              <div className="rounded-md border border-[#bbf7d0] bg-[#f0fdf4] p-4 text-sm text-[#166534]">
                {success}
              </div>
            ) : null}

            <div className="grid gap-5 xl:grid-cols-2">
              <ChipGroup
                label="表达倾向"
                options={expressionOptions}
                value={profile.expression}
                onSelect={(value) => updateField("expression", value)}
              />
              <ChipGroup
                label="年龄段"
                options={ageOptions}
                value={profile.ageRange}
                onSelect={(value) => updateField("ageRange", value)}
              />
              <label className="block space-y-2">
                <span className="text-sm font-medium">身高</span>
                <Input
                  value={profile.height}
                  onChange={(event) => updateField("height", event.target.value)}
                  placeholder="例如 165cm"
                />
              </label>
              <ChipGroup
                label="体型"
                options={bodyOptions}
                value={profile.bodyType}
                onSelect={(value) => updateField("bodyType", value)}
              />
              <ChipGroup
                label="肤色"
                options={skinToneOptions}
                value={profile.skinTone}
                onSelect={(value) => updateField("skinTone", value)}
              />
              <ChipGroup
                label="脸型"
                options={faceOptions}
                value={profile.faceShape}
                onSelect={(value) => updateField("faceShape", value)}
              />
              <ChipGroup
                label="发长"
                options={hairLengthOptions}
                value={profile.hairLength}
                onSelect={(value) => updateField("hairLength", value)}
              />
              <ChipGroup
                label="发色"
                options={hairColorOptions}
                value={profile.hairColor}
                onSelect={(value) => updateField("hairColor", value)}
              />
            </div>
          </Card>

          <Card className="space-y-6 p-5 lg:p-6">
            <h2 className="text-xl font-semibold">风格与边界</h2>
            <MultiChipGroup
              label="日常风格"
              options={styleOptions}
              value={profile.dailyStyle}
              onToggle={(value) => toggleList("dailyStyle", value)}
            />
            <div className="grid gap-5 xl:grid-cols-2">
              <ChipGroup
                label="露肤接受度"
                options={exposureOptions}
                value={profile.exposurePreference}
                onSelect={(value) => updateField("exposurePreference", value)}
              />
              <ChipGroup
                label="妆容熟练度"
                options={makeupOptions}
                value={profile.makeupSkill}
                onSelect={(value) => updateField("makeupSkill", value)}
              />
            </div>
            <MultiChipGroup
              label="穿搭雷区"
              options={avoidOptions}
              value={profile.outfitAvoids}
              onToggle={(value) => toggleList("outfitAvoids", value)}
            />
            <label className="block space-y-2">
              <span className="text-sm font-medium">季节地域</span>
              <Input
                value={profile.regionSeason}
                onChange={(event) => updateField("regionSeason", event.target.value)}
                placeholder="例如 上海春季、北京冬季、广州夏季"
              />
            </label>
          </Card>

          <Card className="space-y-4 p-5 lg:p-6">
            <label className="flex gap-3 text-sm leading-6 text-[#404040]">
              <input
                className="mt-1 h-4 w-4"
                type="checkbox"
                checked={profile.privacyConsent}
                onChange={(event) => updateField("privacyConsent", event.target.checked)}
              />
              <span>我同意保存上述个人档案用于生成出片推荐，并了解可以随时编辑或删除。</span>
            </label>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <Button
                variant="secondary"
                disabled={deleting || saving}
                onClick={handleDelete}
                className="border-[#fecaca] text-[#991b1b] hover:bg-[#fef2f2]"
              >
                <Trash2 size={16} /> 删除档案
              </Button>
              <Button type="submit" disabled={saving || deleting || !profile.privacyConsent}>
                {saving ? "保存中" : "保存个人档案"}
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </main>
  );
}
