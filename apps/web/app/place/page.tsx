"use client";

import { ImagePlus, MapPin, RefreshCcw, Search, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/ui/loading-state";
import { ResponsiveImage } from "@/components/ui/responsive-image";
import { SelectableChip } from "@/components/ui/selectable-chip";
import { Tag } from "@/components/ui/tag";
import { ApiClientError } from "@/lib/api-client";
import { readSession } from "@/lib/auth";
import { trackEvent, trackPageView } from "@/lib/analytics";
import {
  createManualPlace,
  listPlaceTemplates,
  saveSelectedPlace,
  searchPlaces,
  uploadPlaceImage,
  type ManualPlacePayload,
  type PlaceSearchResponse,
} from "@/lib/place";
import type { Place } from "@/types/domain";

const emptyManualPlace: ManualPlacePayload = {
  name: "",
  address: "",
  city: "",
  imageUrl: "",
  decorationStyle: "",
  dominantColors: [],
  lighting: "",
  indoorOutdoor: "indoor",
  photoSpots: [],
  openingHours: "",
};

const colorOptions = ["白色", "木色", "浅灰", "黑色", "绿色", "砖红", "棕色", "米白"];
const spotOptions = ["门头", "窗边座位", "吧台", "长廊", "楼梯", "街角", "外摆座位", "留白墙面"];

function placeImage(place: Place) {
  return place.images[0]?.url;
}

function formatIndoorOutdoor(value?: Place["indoorOutdoor"]) {
  if (value === "indoor") return "室内";
  if (value === "outdoor") return "室外";
  if (value === "mixed") return "室内 / 室外";
  return "待补充";
}

function toggleListValue(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function PlaceCard({
  place,
  selected,
  onSelect,
}: {
  place: Place;
  selected?: boolean;
  onSelect: (place: Place) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(place)}
      className={`w-full rounded-md border bg-white p-3 text-left transition-colors ${
        selected
          ? "border-[#111827] ring-2 ring-[#111827]/10"
          : "border-[#e5e5e5] hover:border-[#a3a3a3]"
      }`}
    >
      <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
        <ResponsiveImage src={placeImage(place)} alt={place.name} />
        <div className="min-w-0">
          <h3 className="break-words text-sm font-semibold">{place.name}</h3>
          <p className="mt-1 line-clamp-2 text-sm leading-6 text-[#737373]">
            {place.address ?? place.styleSummary ?? "暂无地址信息"}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Tag>{formatIndoorOutdoor(place.indoorOutdoor)}</Tag>
            {place.dominantColors.slice(0, 3).map((color) => (
              <Tag key={color} className="bg-[#f5f5f5] text-[#404040]">
                {color}
              </Tag>
            ))}
          </div>
        </div>
      </div>
    </button>
  );
}

function SelectedPlacePanel({ place }: { place: Place }) {
  return (
    <Card className="space-y-4 p-5">
      <div>
        <p className="text-sm font-medium text-[#4f46e5]">已选择地点</p>
        <h2 className="mt-2 text-2xl font-semibold">{place.name}</h2>
        <p className="mt-2 text-sm leading-6 text-[#525252]">
          {place.styleSummary ?? place.reviewSummary ?? "已保存地点基础信息。"}
        </p>
      </div>
      <ResponsiveImage src={placeImage(place)} alt={place.name} />
      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <p className="font-medium">地址</p>
          <p className="mt-1 text-[#737373]">{place.address ?? "待补充"}</p>
        </div>
        <div>
          <p className="font-medium">营业时间</p>
          <p className="mt-1 text-[#737373]">{place.openingHours ?? "待补充"}</p>
        </div>
        <div>
          <p className="font-medium">空间类型</p>
          <p className="mt-1 text-[#737373]">{formatIndoorOutdoor(place.indoorOutdoor)}</p>
        </div>
        <div>
          <p className="font-medium">适合时间</p>
          <p className="mt-1 text-[#737373]">{place.bestPhotoTime ?? "根据现场光线决定"}</p>
        </div>
      </div>
      <div>
        <p className="text-sm font-medium">地点风格</p>
        <p className="mt-1 text-sm leading-6 text-[#737373]">
          {place.decorationStyle ?? "待补充装修风格"}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {place.photoSpots.map((spot) => (
          <Tag key={spot}>{spot}</Tag>
        ))}
      </div>
    </Card>
  );
}

export default function PlacePage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searchResult, setSearchResult] = useState<PlaceSearchResponse | null>(null);
  const [templates, setTemplates] = useState<Place[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [manualPlace, setManualPlace] = useState<ManualPlacePayload>(emptyManualPlace);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    trackPageView("/place");
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }

    listPlaceTemplates(session.token)
      .then(setTemplates)
      .catch(() => undefined);
  }, [router]);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }

    setError("");
    setLoading(true);
    trackEvent("place_input", { query });
    try {
      const result = await searchPlaces(session.token, query);
      setSearchResult(result);
      if (result.candidates.length > 0) {
        trackEvent("place_resolved", { query, candidate_count: result.candidates.length });
      } else {
        trackEvent("place_failed", { query, reason: "no_result" });
      }
    } catch (err) {
      trackEvent("place_failed", { query, reason: "api_error" });
      setError(err instanceof ApiClientError ? err.message : "地点识别失败，请稍后再试");
    } finally {
      setLoading(false);
    }
  }

  function handleSelectPlace(place: Place) {
    setSelectedPlace(place);
    saveSelectedPlace(place);
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const session = readSession();
    if (!file || !session) return;

    setError("");
    setUploading(true);
    try {
      const response = await uploadPlaceImage(session.token, file);
      setManualPlace((current) => ({ ...current, imageUrl: response.url }));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "地点图片上传失败，请换一张图片");
    } finally {
      setUploading(false);
    }
  }

  async function handleManualSave() {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }
    if (!manualPlace.name.trim()) {
      setError("请至少填写地点名称。");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const place = await createManualPlace(session.token, manualPlace);
      handleSelectPlace(place);
      trackEvent("place_resolved", { query: manualPlace.name, source: "manual" });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "手动地点保存失败，请稍后再试");
    } finally {
      setLoading(false);
    }
  }

  const fallbackTemplates = searchResult?.fallbackTemplates.length
    ? searchResult.fallbackTemplates
    : templates;

  return (
    <main className="min-h-screen bg-[#fafafa] px-4 py-6 text-[#171717] lg:px-8">
      <div className="mx-auto grid w-full max-w-7xl gap-5 lg:grid-cols-[380px_1fr]">
        <aside className="space-y-4">
          <Card className="space-y-4 p-5">
            <div>
              <p className="text-sm font-medium text-[#4f46e5]">T9 地点输入</p>
              <h1 className="mt-2 text-2xl font-semibold">输入具体地点</h1>
              <p className="mt-2 text-sm leading-6 text-[#525252]">
                支持店名、街区、展览或餐厅。当前使用 mock POI 服务返回候选地点。
              </p>
            </div>
            <form className="space-y-3" onSubmit={handleSearch}>
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="例如 上海 % Arabica 武康路店"
              />
              <Button type="submit" className="w-full" disabled={!query.trim() || loading}>
                <Search size={16} /> {loading ? "识别中" : "识别地点"}
              </Button>
            </form>
            <Button variant="secondary" className="w-full" onClick={() => setQuery("")}>
              <RefreshCcw size={16} /> 重新输入
            </Button>
            <Button asChild variant="secondary" className="w-full">
              <Link href="/profile">返回档案</Link>
            </Button>
          </Card>

          <Card className="space-y-3 p-5">
            <h2 className="text-sm font-semibold">无结果时继续</h2>
            <label className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-[#d4d4d4] bg-white px-4 py-2 text-sm hover:bg-[#f5f5f5]">
              <ImagePlus size={16} />
              {uploading ? "上传中" : "上传地点图片"}
              <input
                className="hidden"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleUpload}
              />
            </label>
            {manualPlace.imageUrl ? (
              <p className="text-sm text-[#166534]">图片已上传，可用于手动地点补充。</p>
            ) : null}
          </Card>
        </aside>

        <section className="space-y-5">
          {error ? <ErrorState message={error} /> : null}
          {loading && !selectedPlace ? <LoadingState label="正在处理地点信息" /> : null}

          {selectedPlace ? <SelectedPlacePanel place={selectedPlace} /> : null}

          <Card className="space-y-4 p-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold">候选地点</h2>
                <p className="mt-1 text-sm text-[#737373]">
                  选择最接近本次出行的地点，系统会提取风格、光线、机位和营业信息。
                </p>
              </div>
              <MapPin className="text-[#4f46e5]" size={20} />
            </div>

            {searchResult && searchResult.candidates.length === 0 ? (
              <div className="rounded-md border border-dashed border-[#d4d4d4] p-4 text-sm leading-6 text-[#737373]">
                暂时没有识别到候选地点。你可以上传地点图片、手动补充地点风格，或直接使用下方热门模板继续。
              </div>
            ) : null}

            <div className="grid gap-3">
              {searchResult?.candidates.map((place) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  selected={selectedPlace?.id === place.id}
                  onSelect={handleSelectPlace}
                />
              ))}
              {!searchResult ? (
                <div className="rounded-md border border-dashed border-[#d4d4d4] p-4 text-sm text-[#737373]">
                  先输入地点名称，候选结果会显示在这里。
                </div>
              ) : null}
            </div>
          </Card>

          <Card className="space-y-5 p-5">
            <h2 className="text-xl font-semibold">手动补充地点</h2>
            <div className="grid gap-4 xl:grid-cols-2">
              <label className="block space-y-2">
                <span className="text-sm font-medium">地点名称</span>
                <Input
                  value={manualPlace.name}
                  onChange={(event) =>
                    setManualPlace((current) => ({ ...current, name: event.target.value }))
                  }
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm font-medium">城市</span>
                <Input
                  value={manualPlace.city}
                  onChange={(event) =>
                    setManualPlace((current) => ({ ...current, city: event.target.value }))
                  }
                />
              </label>
              <label className="block space-y-2 xl:col-span-2">
                <span className="text-sm font-medium">地址</span>
                <Input
                  value={manualPlace.address}
                  onChange={(event) =>
                    setManualPlace((current) => ({ ...current, address: event.target.value }))
                  }
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm font-medium">装修 / 空间风格</span>
                <Input
                  value={manualPlace.decorationStyle}
                  onChange={(event) =>
                    setManualPlace((current) => ({
                      ...current,
                      decorationStyle: event.target.value,
                    }))
                  }
                  placeholder="例如 复古木质小店"
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm font-medium">光线</span>
                <Input
                  value={manualPlace.lighting}
                  onChange={(event) =>
                    setManualPlace((current) => ({ ...current, lighting: event.target.value }))
                  }
                  placeholder="例如 下午窗边自然光"
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm font-medium">营业时间</span>
                <Input
                  value={manualPlace.openingHours}
                  onChange={(event) =>
                    setManualPlace((current) => ({ ...current, openingHours: event.target.value }))
                  }
                  placeholder="例如 10:00-22:00"
                />
              </label>
              <section className="space-y-2">
                <h3 className="text-sm font-medium">室内 / 室外</h3>
                <div className="flex flex-wrap gap-2">
                  {(["indoor", "outdoor", "mixed"] as const).map((value) => (
                    <SelectableChip
                      key={value}
                      selected={manualPlace.indoorOutdoor === value}
                      onClick={() =>
                        setManualPlace((current) => ({ ...current, indoorOutdoor: value }))
                      }
                    >
                      {formatIndoorOutdoor(value)}
                    </SelectableChip>
                  ))}
                </div>
              </section>
            </div>

            <section className="space-y-2">
              <h3 className="text-sm font-medium">主色调</h3>
              <div className="flex flex-wrap gap-2">
                {colorOptions.map((color) => (
                  <SelectableChip
                    key={color}
                    selected={manualPlace.dominantColors.includes(color)}
                    onClick={() =>
                      setManualPlace((current) => ({
                        ...current,
                        dominantColors: toggleListValue(current.dominantColors, color),
                      }))
                    }
                  >
                    {color}
                  </SelectableChip>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-medium">热门机位</h3>
              <div className="flex flex-wrap gap-2">
                {spotOptions.map((spot) => (
                  <SelectableChip
                    key={spot}
                    selected={manualPlace.photoSpots.includes(spot)}
                    onClick={() =>
                      setManualPlace((current) => ({
                        ...current,
                        photoSpots: toggleListValue(current.photoSpots, spot),
                      }))
                    }
                  >
                    {spot}
                  </SelectableChip>
                ))}
              </div>
            </section>

            <Button onClick={handleManualSave} disabled={loading}>
              <Upload size={16} /> 保存手动地点
            </Button>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="text-xl font-semibold">热门地点模板</h2>
            <div className="grid gap-3 xl:grid-cols-2">
              {fallbackTemplates.map((place) => (
                <PlaceCard
                  key={place.id}
                  place={place}
                  selected={selectedPlace?.id === place.id}
                  onSelect={handleSelectPlace}
                />
              ))}
            </div>
          </Card>
        </section>
      </div>
    </main>
  );
}
