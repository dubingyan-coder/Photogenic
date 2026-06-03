"use client";

import {
  Camera,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  ImageIcon,
  LinkIcon,
  MapPin,
  RefreshCcw,
  Send,
  Share2,
  Shirt,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  WandSparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { ResponsiveImage } from "@/components/ui/responsive-image";
import { Tag } from "@/components/ui/tag";
import { ApiClientError } from "@/lib/api-client";
import { trackEvent, trackPageView } from "@/lib/analytics";
import { readSession } from "@/lib/auth";
import { getCurrentGenerationContextId } from "@/lib/generation-context";
import { readPhotoGoalFromLocal, type SessionPhotoGoal } from "@/lib/photo-goal";
import { readSelectedPlace } from "@/lib/place";
import {
  adjustPlan,
  createPlanShareLink,
  createPlanGenerationTask,
  exportPlanChecklist,
  readLastPlan,
  readLastPlanTask,
  retryPlanGenerationTask,
  type PlanAdjustmentPreset,
  type PlanGenerationTask,
} from "@/lib/plan";
import type { ChecklistItem, Place, Plan, PlanVariant, TutorialCard } from "@/types/domain";

const progressSteps = [
  "分析地点光线和机位",
  "生成穿搭方案",
  "生成妆发参考",
  "生成姿势和同伴拍摄指导",
];

const checklistLabels: Record<ChecklistItem["category"], string> = {
  clothes: "衣服",
  shoes_bags_accessories: "鞋包配饰",
  makeup: "妆容用品",
  hair: "发型工具",
  props: "拍摄道具",
  booking: "预约提醒",
  pre_trip: "出行检查",
};

const adjustmentPresets: { id: PlanAdjustmentPreset; label: string }[] = [
  { id: "change_style", label: "换风格" },
  { id: "use_owned_items", label: "用已有单品" },
  { id: "reduce_exposure", label: "减少露肤" },
  { id: "increase_slimming", label: "增加显瘦" },
  { id: "simplify_makeup", label: "简化妆容" },
  { id: "intensify_makeup", label: "加强妆容" },
  { id: "switch_to_pants", label: "换成裤装" },
  { id: "switch_to_skirt", label: "换成裙装" },
  { id: "change_hair", label: "换发型" },
  { id: "add_sweetness", label: "增加甜感" },
  { id: "add_coolness", label: "增加酷感" },
  { id: "cold_weather", label: "适合冷天" },
  { id: "hot_weather", label: "适合热天" },
];

function formatIndoorOutdoor(value?: Place["indoorOutdoor"]) {
  if (value === "indoor") return "室内";
  if (value === "outdoor") return "室外";
  if (value === "mixed") return "室内 / 室外";
  return "待补充";
}

function firstPlaceImage(place: Place) {
  return place.images[0]?.url;
}

function listText(values: string[]) {
  return values.length ? values.join("、") : "待补充";
}

function InfoRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="min-w-0 rounded-md border border-[#e5e5e5] bg-white p-3">
      <p className="text-xs font-medium text-[#737373]">{label}</p>
      <p className="mt-1 break-words text-sm leading-6 text-[#171717]">{value || "待补充"}</p>
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  if (!items.length) return <p className="text-sm text-[#737373]">暂无补充。</p>;
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-2 text-sm leading-6 text-[#525252]">
          <CheckCircle2 className="mt-1 shrink-0 text-[#16a34a]" size={15} />
          <span className="min-w-0 break-words">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function ReferenceTile({ src, title }: { src?: string; title: string }) {
  return (
    <div className="space-y-2">
      <ResponsiveImage src={src} alt={title} />
      <p className="text-sm font-medium">{title}</p>
    </div>
  );
}

function TutorialCards({ tutorials }: { tutorials: TutorialCard[] }) {
  if (!tutorials.length) return <p className="text-sm text-[#737373]">暂无外部教程卡片。</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {tutorials.map((tutorial) => (
        <a
          key={tutorial.id}
          href={tutorial.url}
          target="_blank"
          rel="noreferrer"
          className="grid gap-3 rounded-md border border-[#e5e5e5] bg-white p-3 transition-colors hover:border-[#a3a3a3] sm:grid-cols-[96px_1fr]"
        >
          <ResponsiveImage src={tutorial.coverUrl} alt={tutorial.title} />
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold">{tutorial.title}</p>
            <p className="mt-2 text-sm text-[#737373]">
              {tutorial.platform} · {tutorial.creatorName}
            </p>
          </div>
        </a>
      ))}
    </div>
  );
}

function PlaceSummary({ place }: { place: Place }) {
  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-start gap-3">
        <MapPin className="mt-1 shrink-0 text-[#4f46e5]" size={20} />
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#4f46e5]">地点摘要</p>
          <h2 className="mt-2 break-words text-2xl font-semibold">{place.name}</h2>
          <p className="mt-2 break-words text-sm leading-6 text-[#525252]">
            {place.styleSummary ?? place.reviewSummary ?? "已选择本次出行地点。"}
          </p>
        </div>
      </div>
      <ResponsiveImage src={firstPlaceImage(place)} alt={place.name} />
      <div className="grid gap-3 sm:grid-cols-2">
        <InfoRow label="地址" value={place.address} />
        <InfoRow label="营业时间" value={place.openingHours} />
        <InfoRow label="空间类型" value={formatIndoorOutdoor(place.indoorOutdoor)} />
        <InfoRow label="适合拍照时间" value={place.bestPhotoTime} />
        <InfoRow label="光线" value={place.lighting} />
        <InfoRow label="拥挤程度" value={place.crowdLevel} />
      </div>
    </Card>
  );
}

function InspirationBoard({ plan, variant }: { plan: Plan; variant: PlanVariant }) {
  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center gap-2">
        <ImageIcon className="text-[#4f46e5]" size={18} />
        <h2 className="text-xl font-semibold">灵感板</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ReferenceTile src={firstPlaceImage(plan.place)} title="地点真实图" />
        <ReferenceTile src={variant.outfit.referenceImageUrl} title="穿搭参考" />
        <ReferenceTile src={variant.makeup.referenceImageUrl} title="妆容参考" />
        <ReferenceTile src={variant.hair.referenceImageUrl} title="发型参考" />
      </div>
      <div className="flex flex-wrap gap-2">
        {plan.place.dominantColors.map((color) => (
          <Tag key={color}>{color}</Tag>
        ))}
        {variant.styleSummary
          .split(/[，、。]/)
          .filter(Boolean)
          .slice(0, 4)
          .map((keyword) => (
            <Tag key={keyword} className="bg-[#eef2ff] text-[#312e81]">
              {keyword}
            </Tag>
          ))}
      </div>
    </Card>
  );
}

function OutfitModule({ variant }: { variant: PlanVariant }) {
  const outfit = variant.outfit;
  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center gap-2">
        <Shirt className="text-[#4f46e5]" size={18} />
        <h2 className="text-xl font-semibold">穿搭推荐</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <InfoRow label="上衣" value={outfit.top} />
        <InfoRow label="下装" value={outfit.bottom} />
        <InfoRow label="鞋" value={outfit.shoes} />
        <InfoRow label="包" value={outfit.bag} />
        <InfoRow label="配饰" value={listText(outfit.accessories)} />
        <InfoRow label="颜色" value={listText(outfit.colors)} />
      </div>
      <section className="grid gap-4 lg:grid-cols-3">
        <div>
          <h3 className="text-sm font-semibold">替代单品</h3>
          <div className="mt-2">
            <BulletList items={outfit.alternatives} />
          </div>
        </div>
        <div>
          <h3 className="text-sm font-semibold">避雷点</h3>
          <div className="mt-2">
            <BulletList items={outfit.avoidNotes} />
          </div>
        </div>
        <div>
          <h3 className="text-sm font-semibold">购买建议</h3>
          <div className="mt-2">
            <BulletList items={outfit.purchaseSuggestions} />
          </div>
        </div>
      </section>
    </Card>
  );
}

function MakeupModule({ variant }: { variant: PlanVariant }) {
  return (
    <Card className="space-y-4 p-5">
      <h2 className="text-xl font-semibold">妆容推荐</h2>
      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <ReferenceTile src={variant.makeup.referenceImageUrl} title="妆容参考图" />
        <div className="space-y-4">
          <p className="text-sm leading-6 text-[#525252]">{variant.makeup.style}</p>
          <BulletList items={variant.makeup.steps} />
          <TutorialCards tutorials={variant.makeup.tutorials} />
        </div>
      </div>
    </Card>
  );
}

function HairModule({ variant }: { variant: PlanVariant }) {
  return (
    <Card className="space-y-4 p-5">
      <h2 className="text-xl font-semibold">发型推荐</h2>
      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <ReferenceTile src={variant.hair.referenceImageUrl} title="发型参考图" />
        <div className="space-y-4">
          <p className="text-sm leading-6 text-[#525252]">{variant.hair.style}</p>
          <BulletList items={variant.hair.changeSuggestions} />
          <div className="flex flex-wrap gap-2">
            {variant.hair.accessories.map((accessory) => (
              <Tag key={accessory}>{accessory}</Tag>
            ))}
          </div>
          <TutorialCards tutorials={variant.hair.tutorials} />
        </div>
      </div>
    </Card>
  );
}

function PoseModule({ variant }: { variant: PlanVariant }) {
  return (
    <Card className="space-y-4 p-5">
      <h2 className="text-xl font-semibold">姿势与机位</h2>
      <div className="grid gap-4 xl:grid-cols-2">
        {variant.poses.map((pose) => (
          <section key={pose.id} className="rounded-md border border-[#e5e5e5] bg-white p-3">
            <ResponsiveImage src={pose.referenceImageUrl} alt={pose.cameraPosition} />
            <h3 className="mt-3 break-words text-sm font-semibold">{pose.cameraPosition}</h3>
            <div className="mt-3 grid gap-2">
              <InfoRow label="动作" value={pose.action} />
              <InfoRow label="手脚" value={pose.handsAndFeet} />
              <InfoRow label="表情" value={pose.expression} />
              <InfoRow label="视线" value={pose.gaze} />
              <InfoRow label="构图" value={pose.composition} />
            </div>
          </section>
        ))}
      </div>
    </Card>
  );
}

function ShootingModule({ variant }: { variant: PlanVariant }) {
  const guide = variant.shootingGuide;
  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center gap-2">
        <Camera className="text-[#4f46e5]" size={18} />
        <h2 className="text-xl font-semibold">同伴拍摄指导</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <InfoRow label="手机镜头" value={guide.lens} />
        <InfoRow label="横竖构图" value={guide.orientation} />
        <InfoRow label="站位距离" value={guide.distance} />
        <InfoRow label="拍摄角度" value={guide.angle} />
      </div>
      <InfoRow label="连拍建议" value={guide.burstAdvice} />
      <section className="grid gap-4 lg:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold">引导被拍者</h3>
          <div className="mt-2">
            <BulletList items={guide.directingTips} />
          </div>
        </div>
        <div>
          <h3 className="text-sm font-semibold">避开杂物 / 路人</h3>
          <div className="mt-2">
            <BulletList items={guide.clutterAvoidanceTips} />
          </div>
        </div>
      </section>
    </Card>
  );
}

function ChecklistModule({ plan }: { plan: Plan }) {
  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center gap-2">
        <ClipboardList className="text-[#4f46e5]" size={18} />
        <h2 className="text-xl font-semibold">准备清单</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {plan.checklist.items.map((item) => (
          <div key={item.id} className="flex gap-3 rounded-md border border-[#e5e5e5] bg-white p-3">
            <CheckCircle2 className="mt-0.5 shrink-0 text-[#16a34a]" size={18} />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#737373]">{checklistLabels[item.category]}</p>
              <p className="mt-1 break-words text-sm leading-6">{item.label}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function MissingSteps({ hasPlace, hasGoal }: { hasPlace: boolean; hasGoal: boolean }) {
  if (hasPlace && hasGoal) return null;
  return (
    <ErrorState
      title="还不能生成方案"
      message={`请先完成${!hasPlace ? "地点选择" : ""}${!hasPlace && !hasGoal ? "和" : ""}${!hasGoal ? "拍照目标" : ""}。`}
      action={
        <div className="flex flex-wrap gap-2">
          {!hasPlace ? (
            <Button asChild variant="secondary">
              <Link href="/place">去选地点</Link>
            </Button>
          ) : null}
          {!hasGoal ? (
            <Button asChild variant="secondary">
              <Link href="/photo-goal">去选目标</Link>
            </Button>
          ) : null}
        </div>
      }
    />
  );
}

export default function PlanPage() {
  const router = useRouter();
  const [contextId, setContextId] = useState("");
  const [place, setPlace] = useState<Place | null>(null);
  const [savedGoal, setSavedGoal] = useState<SessionPhotoGoal | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [task, setTask] = useState<PlanGenerationTask | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const [adjustmentInstruction, setAdjustmentInstruction] = useState("");
  const [adjustmentMessage, setAdjustmentMessage] = useState("");
  const [adjustmentWarnings, setAdjustmentWarnings] = useState<string[]>([]);
  const [tabooHits, setTabooHits] = useState<string[]>([]);
  const [exportingChecklist, setExportingChecklist] = useState(false);
  const [creatingShareLink, setCreatingShareLink] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [satisfactionMessage, setSatisfactionMessage] = useState("");
  const [error, setError] = useState("");
  const viewedPlanIds = useRef<Set<string>>(new Set());

  const variants = plan ? [plan.mainVariant, ...plan.alternativeVariants] : [];
  const selectedVariant =
    variants.find((variant) => variant.id === selectedVariantId) ?? plan?.mainVariant;
  const isGenerating = loading || task?.status === "queued" || task?.status === "running";
  const canGenerate = Boolean(contextId && place && savedGoal);

  useEffect(() => {
    trackPageView("/plan");
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }
    queueMicrotask(() => {
      const storedPlan = readLastPlan();
      setPlan(storedPlan);
      setTask(readLastPlanTask());
      setSelectedVariantId(storedPlan?.mainVariant.id ?? null);
      const nextContextId = getCurrentGenerationContextId();
      setContextId(nextContextId);
      setSavedGoal(readPhotoGoalFromLocal(nextContextId));
      setPlace(readSelectedPlace());
    });
  }, [router]);

  useEffect(() => {
    if (!plan || viewedPlanIds.current.has(plan.id)) return;
    viewedPlanIds.current.add(plan.id);
    trackEvent("plan_viewed", {
      plan_id: plan.id,
      version: plan.version,
      place_id: plan.place.id,
    });
  }, [plan]);

  async function handleGenerate() {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }
    if (!place) {
      setError("请先选择地点。");
      return;
    }
    if (!contextId) {
      setError("生成上下文初始化失败，请刷新后重试。");
      return;
    }

    setLoading(true);
    setError("");
    trackEvent("plan_generation_started", { context_id: contextId, place_id: place.id });
    try {
      const nextTask = await createPlanGenerationTask(session.token, { contextId, place });
      setTask(nextTask);
      if (nextTask.status === "failed") {
        trackEvent("plan_generation_failed", {
          context_id: contextId,
          error: nextTask.error ?? "unknown",
        });
        setError(nextTask.error ?? "方案生成失败，请重试。");
        return;
      }
      if (nextTask.plan) {
        setPlan(nextTask.plan);
        setSelectedVariantId(nextTask.plan.mainVariant.id);
        setAdjustmentMessage("");
        setAdjustmentWarnings([]);
        setTabooHits([]);
        trackEvent("plan_generation_succeeded", {
          context_id: contextId,
          plan_id: nextTask.plan.id,
        });
      }
    } catch (err) {
      trackEvent("plan_generation_failed", { context_id: contextId, error: "request_failed" });
      setError(err instanceof ApiClientError ? err.message : "方案生成失败，请稍后再试");
    } finally {
      setLoading(false);
    }
  }

  async function handleRetry() {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }
    if (!task) {
      await handleGenerate();
      return;
    }

    setLoading(true);
    setError("");
    try {
      const nextTask = await retryPlanGenerationTask(session.token, task.id);
      setTask(nextTask);
      if (nextTask.plan) {
        setPlan(nextTask.plan);
        setSelectedVariantId(nextTask.plan.mainVariant.id);
        setAdjustmentMessage("");
        setAdjustmentWarnings([]);
        setTabooHits([]);
        trackEvent("plan_generation_succeeded", {
          context_id: contextId,
          plan_id: nextTask.plan.id,
        });
      } else {
        setError(nextTask.error ?? "方案生成失败，请重试。");
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "方案重试失败，请稍后再试");
    } finally {
      setLoading(false);
    }
  }

  async function handleAdjust(preset?: PlanAdjustmentPreset) {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }
    if (!plan) {
      setError("请先生成方案。");
      return;
    }
    const instruction = adjustmentInstruction.trim();
    if (!preset && !instruction) {
      setError("请输入调整要求，或选择一个预设调整。");
      return;
    }

    setAdjusting(true);
    setError("");
    setAdjustmentMessage("");
    try {
      const result = await adjustPlan(session.token, plan.id, {
        preset,
        instruction: preset ? undefined : instruction,
      });
      const nextVariantIds = [
        result.plan.mainVariant.id,
        ...result.plan.alternativeVariants.map((variant) => variant.id),
      ];
      setPlan(result.plan);
      setSelectedVariantId(
        selectedVariantId && nextVariantIds.includes(selectedVariantId)
          ? selectedVariantId
          : result.plan.mainVariant.id,
      );
      setAdjustmentMessage(`已应用：${result.appliedSummary}`);
      setAdjustmentWarnings(result.warnings);
      setTabooHits(result.tabooHits);
      if (!preset) setAdjustmentInstruction("");
      trackEvent("plan_adjusted", {
        plan_id: result.plan.id,
        version: result.plan.version,
        preset: preset ?? "custom",
        adjustment_count: result.adjustmentCount,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "方案调整失败，请稍后再试");
    } finally {
      setAdjusting(false);
    }
  }

  async function copyText(text: string) {
    await navigator.clipboard.writeText(text);
  }

  function downloadText(filename: string, text: string) {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  async function handleChecklistExport(mode: "copy" | "download") {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }
    if (!plan) {
      setError("请先生成方案。");
      return;
    }

    setExportingChecklist(true);
    setError("");
    setShareMessage("");
    try {
      const exported = await exportPlanChecklist(session.token, plan.id);
      if (mode === "copy") {
        await copyText(exported.text);
        setShareMessage("准备清单已复制。");
      } else {
        downloadText(exported.filename, exported.text);
        setShareMessage("准备清单已下载。");
      }
      trackEvent("checklist_exported", {
        plan_id: plan.id,
        version: plan.version,
        mode,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "准备清单导出失败，请稍后再试");
    } finally {
      setExportingChecklist(false);
    }
  }

  async function handleCreateShareLink() {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }
    if (!plan) {
      setError("请先生成方案。");
      return;
    }

    setCreatingShareLink(true);
    setError("");
    setShareMessage("");
    try {
      const shareLink = await createPlanShareLink(session.token, plan.id);
      const nextShareUrl = `${window.location.origin}/share/${encodeURIComponent(shareLink.token)}`;
      setShareUrl(nextShareUrl);
      await copyText(nextShareUrl);
      setShareMessage("分享链接已生成并复制。");
      trackEvent("share_link_created", {
        plan_id: plan.id,
        version: plan.version,
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "分享链接生成失败，请稍后再试");
    } finally {
      setCreatingShareLink(false);
    }
  }

  async function handleCopyShareLink() {
    if (!shareUrl) return;
    try {
      await copyText(shareUrl);
      setShareMessage("分享链接已复制。");
    } catch {
      setShareMessage("复制失败，请手动选中链接。");
    }
  }

  function handlePlanSatisfaction(score: "positive" | "negative") {
    if (!plan) return;
    trackEvent("plan_satisfaction_submitted", {
      plan_id: plan.id,
      version: plan.version,
      score,
    });
    setSatisfactionMessage(score === "positive" ? "已记录满意反馈。" : "已记录调整反馈。");
  }

  return (
    <main className="min-h-screen bg-[#fafafa] px-4 py-6 text-[#171717] lg:px-8">
      <div className="mx-auto grid w-full max-w-7xl gap-5 lg:grid-cols-[340px_1fr]">
        <aside className="space-y-4">
          <Card className="space-y-4 p-5">
            <div className="flex items-center gap-2">
              <WandSparkles className="text-[#4f46e5]" size={20} />
              <p className="text-sm font-medium text-[#4f46e5]">出片方案工作台</p>
            </div>
            <div>
              <h1 className="text-2xl font-semibold">生成并查看出片方案</h1>
              <p className="mt-3 text-sm leading-6 text-[#525252]">
                桌面端为工作台布局，移动端会按模块纵向展示完整方案。
              </p>
            </div>
            <div className="space-y-2">
              <Button
                className="w-full"
                onClick={handleGenerate}
                disabled={!canGenerate || loading}
              >
                <Sparkles size={16} /> {loading ? "生成中" : plan ? "重新生成方案" : "生成方案"}
              </Button>
              <Button
                className="w-full"
                variant="secondary"
                onClick={handleRetry}
                disabled={loading || !task}
              >
                <RefreshCcw size={16} /> 失败后重试
              </Button>
              <Button asChild className="w-full" variant="secondary">
                <Link href="/photo-goal">返回拍照目标</Link>
              </Button>
            </div>
          </Card>

          <Card className="space-y-3 p-5">
            <h2 className="text-sm font-semibold">生成状态</h2>
            <div className="space-y-2">
              {progressSteps.map((step, index) => (
                <div key={step} className="flex items-center gap-2 text-sm text-[#525252]">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${isGenerating || plan ? "bg-[#16a34a]" : "bg-[#d4d4d4]"}`}
                  />
                  <span>
                    {index + 1}. {step}
                  </span>
                </div>
              ))}
            </div>
            {task?.warnings.length ? (
              <div className="rounded-md bg-[#fff7ed] p-3 text-sm leading-6 text-[#9a3412]">
                {task.warnings.join(" ")}
              </div>
            ) : null}
          </Card>

          <MissingSteps hasPlace={Boolean(place)} hasGoal={Boolean(savedGoal)} />

          {plan ? (
            <Card className="space-y-3 p-5">
              <h2 className="text-sm font-semibold">切换方案</h2>
              <div className="space-y-2">
                {variants.map((variant) => (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`w-full rounded-md border p-3 text-left text-sm transition-colors ${
                      selectedVariant?.id === variant.id
                        ? "border-[#111827] bg-[#f5f5f5]"
                        : "border-[#e5e5e5] bg-white hover:border-[#a3a3a3]"
                    }`}
                  >
                    <span className="font-semibold">{variant.title}</span>
                    <span className="mt-1 block leading-6 text-[#737373]">
                      {variant.styleSummary}
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          ) : null}

          {plan ? (
            <Card className="space-y-4 p-5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="text-[#4f46e5]" size={18} />
                <h2 className="text-sm font-semibold">方案调整</h2>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {adjustmentPresets.map((preset) => (
                  <Button
                    key={preset.id}
                    variant="secondary"
                    className="min-h-10 px-2 text-xs"
                    onClick={() => void handleAdjust(preset.id)}
                    disabled={adjusting}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
              <form
                className="space-y-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleAdjust();
                }}
              >
                <textarea
                  value={adjustmentInstruction}
                  onChange={(event) => setAdjustmentInstruction(event.target.value)}
                  maxLength={300}
                  placeholder="例如：更甜一点，但妆容简单一些"
                  className="min-h-24 w-full resize-none rounded-md border border-[#d4d4d4] bg-white px-3 py-2 text-sm leading-6 outline-none transition-colors placeholder:text-[#737373] focus:border-[#111827]"
                />
                <Button className="w-full" type="submit" disabled={adjusting}>
                  <Send size={16} /> {adjusting ? "调整中" : "提交调整"}
                </Button>
              </form>
              {tabooHits.length ? (
                <div className="space-y-3 rounded-md border border-[#fed7aa] bg-[#fff7ed] p-3">
                  <div className="flex gap-2 text-sm leading-6 text-[#9a3412]">
                    <ShieldAlert className="mt-1 shrink-0" size={16} />
                    <span className="min-w-0 break-words">命中雷区：{tabooHits.join("、")}</span>
                  </div>
                  <Button
                    className="w-full"
                    variant="secondary"
                    onClick={() => void handleAdjust("avoid_taboo")}
                    disabled={adjusting}
                  >
                    一键替换雷区
                  </Button>
                </div>
              ) : null}
              {adjustmentMessage ? (
                <p className="rounded-md bg-[#ecfdf5] p-3 text-sm leading-6 text-[#166534]">
                  {adjustmentMessage}
                </p>
              ) : null}
              {adjustmentWarnings.length ? (
                <div className="rounded-md bg-[#fff7ed] p-3 text-sm leading-6 text-[#9a3412]">
                  {adjustmentWarnings.join(" ")}
                </div>
              ) : null}
            </Card>
          ) : null}

          {plan ? (
            <Card className="space-y-4 p-5">
              <div className="flex items-center gap-2">
                <Share2 className="text-[#4f46e5]" size={18} />
                <h2 className="text-sm font-semibold">导出与分享</h2>
              </div>
              <div className="space-y-2">
                <Button
                  className="w-full"
                  variant="secondary"
                  onClick={() => void handleChecklistExport("copy")}
                  disabled={exportingChecklist}
                >
                  <Copy size={16} /> 复制清单
                </Button>
                <Button
                  className="w-full"
                  variant="secondary"
                  onClick={() => void handleChecklistExport("download")}
                  disabled={exportingChecklist}
                >
                  <Download size={16} /> 下载清单
                </Button>
                <Button
                  className="w-full"
                  onClick={() => void handleCreateShareLink()}
                  disabled={creatingShareLink}
                >
                  <LinkIcon size={16} /> {creatingShareLink ? "生成中" : "生成分享链接"}
                </Button>
              </div>
              {shareUrl ? (
                <div className="space-y-2">
                  <p className="break-all rounded-md border border-[#e5e5e5] bg-[#fafafa] p-3 text-xs leading-5 text-[#525252]">
                    {shareUrl}
                  </p>
                  <Button
                    className="w-full"
                    variant="secondary"
                    onClick={() => void handleCopyShareLink()}
                  >
                    <Copy size={16} /> 复制链接
                  </Button>
                </div>
              ) : null}
              {shareMessage ? (
                <p className="rounded-md bg-[#ecfdf5] p-3 text-sm leading-6 text-[#166534]">
                  {shareMessage}
                </p>
              ) : null}
            </Card>
          ) : null}
        </aside>

        <section className="space-y-5">
          {error ? (
            <ErrorState message={error} action={<Button onClick={handleRetry}>重试生成</Button>} />
          ) : null}
          {isGenerating ? <LoadingState label="正在生成穿搭、妆发、姿势和准备清单" /> : null}

          {plan && selectedVariant ? (
            <>
              <Card className="space-y-3 p-5">
                <p className="text-sm font-medium text-[#4f46e5]">主结果</p>
                <h2 className="break-words text-2xl font-semibold lg:text-3xl">{plan.title}</h2>
                <p className="break-words text-sm leading-6 text-[#525252]">{plan.summary}</p>
                <div className="flex flex-col gap-2 border-t border-[#e5e5e5] pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-[#737373]">这版方案是否符合预期？</p>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => handlePlanSatisfaction("positive")}>
                      <ThumbsUp size={16} /> 满意
                    </Button>
                    <Button variant="secondary" onClick={() => handlePlanSatisfaction("negative")}>
                      <ThumbsDown size={16} /> 需调整
                    </Button>
                  </div>
                </div>
                {satisfactionMessage ? (
                  <p className="rounded-md bg-[#ecfdf5] p-3 text-sm leading-6 text-[#166534]">
                    {satisfactionMessage}
                  </p>
                ) : null}
              </Card>
              <PlaceSummary place={plan.place} />
              <InspirationBoard plan={plan} variant={selectedVariant} />
              <OutfitModule variant={selectedVariant} />
              <MakeupModule variant={selectedVariant} />
              <HairModule variant={selectedVariant} />
              <PoseModule variant={selectedVariant} />
              <ShootingModule variant={selectedVariant} />
              <ChecklistModule plan={plan} />
            </>
          ) : (
            <Card className="space-y-4 p-5">
              <h2 className="text-xl font-semibold">方案预览区</h2>
              <p className="text-sm leading-6 text-[#737373]">
                完成地点、单品和拍照目标后，点击左侧生成按钮。生成完成后这里会展示地点摘要、灵感板、穿搭、妆容、发型、姿势机位、同伴拍摄指导和准备清单。
              </p>
            </Card>
          )}
        </section>
      </div>
    </main>
  );
}
