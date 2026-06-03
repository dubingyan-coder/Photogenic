"use client";

import { CalendarDays, Heart, History, MapPin, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { ApiClientError } from "@/lib/api-client";
import { trackEvent, trackPageView } from "@/lib/analytics";
import { readSession } from "@/lib/auth";
import {
  deleteHistoryPlan,
  favoritePlan,
  listFavoritePlans,
  listHistoryPlans,
  saveLastPlan,
  unfavoritePlan,
} from "@/lib/plan";
import type { Plan } from "@/types/domain";

type PlanLibraryMode = "history" | "favorites";

type PlanListItem = {
  plan: Plan;
  favoriteId?: string;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function goalText(plan: Plan) {
  const parts = [...plan.photoGoal.presets];
  if (plan.photoGoal.customText) parts.push(plan.photoGoal.customText);
  return parts.length ? parts.join("、") : "自然耐看";
}

export function PlanLibraryPage({ mode }: { mode: PlanLibraryMode }) {
  const router = useRouter();
  const isFavorites = mode === "favorites";
  const [items, setItems] = useState<PlanListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingPlanId, setPendingPlanId] = useState("");
  const [error, setError] = useState("");

  async function loadItems() {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }

    setLoading(true);
    setError("");
    try {
      if (isFavorites) {
        const favorites = await listFavoritePlans(session.token);
        setItems(favorites.map((item) => ({ plan: item.plan, favoriteId: item.favorite.id })));
      } else {
        const plans = await listHistoryPlans(session.token);
        setItems(plans.map((plan) => ({ plan })));
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "方案列表读取失败，请稍后再试");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    trackPageView(isFavorites ? "/favorites" : "/history");
    queueMicrotask(() => {
      void loadItems();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFavorites]);

  function openPlan(plan: Plan) {
    saveLastPlan(plan);
  }

  async function handleFavorite(plan: Plan) {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }
    setPendingPlanId(plan.id);
    setError("");
    try {
      await favoritePlan(session.token, plan.id);
      trackEvent("plan_favorited", { plan_id: plan.id, source: mode });
      await loadItems();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "收藏失败，请稍后再试");
    } finally {
      setPendingPlanId("");
    }
  }

  async function handleUnfavorite(plan: Plan) {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }
    setPendingPlanId(plan.id);
    setError("");
    try {
      await unfavoritePlan(session.token, plan.id);
      await loadItems();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "取消收藏失败，请稍后再试");
    } finally {
      setPendingPlanId("");
    }
  }

  async function handleDelete(plan: Plan) {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }
    setPendingPlanId(plan.id);
    setError("");
    try {
      await deleteHistoryPlan(session.token, plan.id);
      setItems((current) => current.filter((item) => item.plan.id !== plan.id));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "删除历史方案失败，请稍后再试");
    } finally {
      setPendingPlanId("");
    }
  }

  return (
    <main className="min-h-screen bg-[#fafafa] px-4 py-6 text-[#171717] lg:px-8">
      <div className="mx-auto w-full max-w-6xl space-y-5">
        <section className="flex flex-col gap-4 rounded-md border border-[#e5e5e5] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-medium text-[#4f46e5]">
              {isFavorites ? <Heart size={16} /> : <History size={16} />}
              {isFavorites ? "收藏方案" : "历史方案"}
            </p>
            <h1 className="mt-2 text-2xl font-semibold">{isFavorites ? "收藏夹" : "历史记录"}</h1>
            <p className="mt-2 text-sm leading-6 text-[#525252]">
              {isFavorites ? "集中查看已经收藏的出片方案。" : "生成成功的方案会自动保存到这里。"}
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild variant="secondary">
              <Link href={isFavorites ? "/history" : "/favorites"}>
                {isFavorites ? "查看历史" : "查看收藏"}
              </Link>
            </Button>
            <Button asChild>
              <Link href="/plan">返回方案工作台</Link>
            </Button>
          </div>
        </section>

        {error ? (
          <ErrorState
            message={error}
            action={<Button onClick={() => void loadItems()}>重试</Button>}
          />
        ) : null}
        {loading ? <LoadingState label="正在读取方案列表" /> : null}

        {!loading && !items.length ? (
          <Card className="space-y-3 p-5">
            <h2 className="text-xl font-semibold">
              {isFavorites ? "还没有收藏方案" : "还没有历史方案"}
            </h2>
            <p className="text-sm leading-6 text-[#737373]">
              {isFavorites
                ? "在历史或方案详情里收藏喜欢的方案后，会出现在这里。"
                : "完成一次方案生成后，会自动保存历史记录。"}
            </p>
            <Button asChild>
              <Link href="/plan">去生成方案</Link>
            </Button>
          </Card>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-2">
          {items.map(({ plan }) => (
            <Card key={plan.id} className="space-y-4 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 className="break-words text-xl font-semibold">{plan.title}</h2>
                  <p className="mt-2 line-clamp-3 break-words text-sm leading-6 text-[#525252]">
                    {plan.summary}
                  </p>
                </div>
                <span className="shrink-0 rounded-md bg-[#eef2ff] px-2 py-1 text-xs text-[#312e81]">
                  v{plan.version}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex min-w-0 gap-2 rounded-md border border-[#e5e5e5] bg-white p-3 text-sm">
                  <MapPin className="mt-0.5 shrink-0 text-[#4f46e5]" size={16} />
                  <span className="min-w-0 break-words">{plan.place.name}</span>
                </div>
                <div className="flex min-w-0 gap-2 rounded-md border border-[#e5e5e5] bg-white p-3 text-sm">
                  <CalendarDays className="mt-0.5 shrink-0 text-[#4f46e5]" size={16} />
                  <span>{formatDate(plan.createdAt)}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {goalText(plan)
                  .split("、")
                  .slice(0, 4)
                  .map((goal) => (
                    <span
                      key={goal}
                      className="rounded-md bg-[#f5f5f5] px-2 py-1 text-xs text-[#525252]"
                    >
                      {goal}
                    </span>
                  ))}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button asChild className="flex-1" onClick={() => openPlan(plan)}>
                  <Link href="/plan">查看详情</Link>
                </Button>
                {isFavorites ? (
                  <Button
                    className="flex-1"
                    variant="secondary"
                    onClick={() => void handleUnfavorite(plan)}
                    disabled={pendingPlanId === plan.id}
                  >
                    <Heart size={16} /> 取消收藏
                  </Button>
                ) : (
                  <Button
                    className="flex-1"
                    variant="secondary"
                    onClick={() => void handleFavorite(plan)}
                    disabled={pendingPlanId === plan.id}
                  >
                    <Heart size={16} /> 收藏
                  </Button>
                )}
                {!isFavorites ? (
                  <Button
                    className="flex-1"
                    variant="secondary"
                    onClick={() => void handleDelete(plan)}
                    disabled={pendingPlanId === plan.id}
                  >
                    <Trash2 size={16} /> 删除
                  </Button>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </main>
  );
}
