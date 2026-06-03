"use client";

import { Camera, CheckCircle2, ClipboardList, MapPin } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { ResponsiveImage } from "@/components/ui/responsive-image";
import { ApiClientError } from "@/lib/api-client";
import { trackEvent, trackPageView } from "@/lib/analytics";
import { getPublicPlanShare } from "@/lib/plan";
import type { ChecklistItem, Place, PublicPlanSnapshot } from "@/types/domain";

const checklistLabels: Record<ChecklistItem["category"], string> = {
  clothes: "衣服",
  shoes_bags_accessories: "鞋包配饰",
  makeup: "妆容用品",
  hair: "发型工具",
  props: "拍摄道具",
  booking: "预约提醒",
  pre_trip: "出行检查",
};

function firstPlaceImage(place: Place) {
  return place.images[0]?.url;
}

function formatIndoorOutdoor(value?: Place["indoorOutdoor"]) {
  if (value === "indoor") return "室内";
  if (value === "outdoor") return "室外";
  if (value === "mixed") return "室内 / 室外";
  return "待补充";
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

function PlaceSummary({ plan }: { plan: PublicPlanSnapshot }) {
  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-start gap-3">
        <MapPin className="mt-1 shrink-0 text-[#4f46e5]" size={20} />
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#4f46e5]">地点摘要</p>
          <h2 className="mt-2 break-words text-2xl font-semibold">{plan.place.name}</h2>
          <p className="mt-2 break-words text-sm leading-6 text-[#525252]">
            {plan.place.styleSummary ?? plan.place.reviewSummary ?? plan.summary}
          </p>
        </div>
      </div>
      <ResponsiveImage src={firstPlaceImage(plan.place)} alt={plan.place.name} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <InfoRow label="地址" value={plan.place.address} />
        <InfoRow label="营业时间" value={plan.place.openingHours} />
        <InfoRow label="空间类型" value={formatIndoorOutdoor(plan.place.indoorOutdoor)} />
        <InfoRow label="适合拍照时间" value={plan.place.bestPhotoTime} />
      </div>
    </Card>
  );
}

function PoseAndShooting({ plan }: { plan: PublicPlanSnapshot }) {
  const variant = plan.mainVariant;
  const guide = variant.shootingGuide;
  return (
    <Card className="space-y-5 p-5">
      <div className="flex items-center gap-2">
        <Camera className="text-[#4f46e5]" size={18} />
        <h2 className="text-xl font-semibold">机位、姿势和拍摄指导</h2>
      </div>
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

function ChecklistShare({ plan }: { plan: PublicPlanSnapshot }) {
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

export default function SharePage() {
  const params = useParams<{ token: string }>();
  const token = useMemo(() => params.token, [params.token]);
  const [plan, setPlan] = useState<PublicPlanSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    trackPageView(`/share/${token}`);
    let active = true;
    async function loadShare() {
      setLoading(true);
      setError("");
      try {
        const response = await getPublicPlanShare(token);
        if (!active) return;
        setPlan(response.publicSnapshot);
        trackEvent("share_link_opened", {
          token,
          plan_id: response.publicSnapshot.id,
        });
      } catch (err) {
        if (!active) return;
        setError(err instanceof ApiClientError ? err.message : "分享链接读取失败，请稍后再试");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadShare();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <main className="min-h-screen bg-[#fafafa] px-4 py-6 text-[#171717] lg:px-8">
      <div className="mx-auto w-full max-w-5xl space-y-5">
        {loading ? <LoadingState label="正在读取分享方案" /> : null}
        {error ? <ErrorState title="分享链接不可用" message={error} /> : null}
        {plan ? (
          <>
            <Card className="space-y-3 p-5">
              <p className="text-sm font-medium text-[#4f46e5]">只读分享方案</p>
              <h1 className="break-words text-2xl font-semibold lg:text-3xl">{plan.title}</h1>
              <p className="break-words text-sm leading-6 text-[#525252]">{plan.summary}</p>
            </Card>
            <PlaceSummary plan={plan} />
            <PoseAndShooting plan={plan} />
            <ChecklistShare plan={plan} />
          </>
        ) : null}
      </div>
    </main>
  );
}
