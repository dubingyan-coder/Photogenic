"use client";

import { Activity, BarChart3, ClipboardList, LogIn, Route, Sparkles } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getAnalyticsSummary, getStoredEvents, trackPageView } from "@/lib/analytics";

type MetricCardProps = {
  icon: ReactNode;
  label: string;
  value: string | number;
};

function formatRate(value: number) {
  return `${Math.round(value * 100)}%`;
}

function MetricCard({ icon, label, value }: MetricCardProps) {
  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-[#4f46e5]">
        {icon}
        <span>{label}</span>
      </div>
      <p className="text-2xl font-semibold">{value}</p>
    </Card>
  );
}

export default function MetricsPage() {
  const [summary, setSummary] = useState(() => getAnalyticsSummary());
  const [eventCount, setEventCount] = useState(() => getStoredEvents().length);

  useEffect(() => {
    trackPageView("/metrics");
    queueMicrotask(() => {
      setSummary(getAnalyticsSummary());
      setEventCount(getStoredEvents().length);
    });
  }, []);

  return (
    <main className="min-h-screen bg-[#fafafa] px-4 py-6 text-[#171717] lg:px-8">
      <div className="mx-auto w-full max-w-7xl space-y-5">
        <section className="flex flex-col gap-4 rounded-md border border-[#e5e5e5] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-medium text-[#4f46e5]">
              <BarChart3 size={16} /> 数据指标
            </p>
            <h1 className="mt-2 text-2xl font-semibold">MVP 指标概览</h1>
            <p className="mt-2 text-sm leading-6 text-[#525252]">本地事件总数：{eventCount}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="secondary"
              onClick={() => {
                setSummary(getAnalyticsSummary());
                setEventCount(getStoredEvents().length);
              }}
            >
              刷新数据
            </Button>
            <Button asChild>
              <Link href="/">返回首页</Link>
            </Button>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            icon={<ClipboardList size={16} />}
            label="导出 / 分享率"
            value={formatRate(summary.northStar.exportOrShareRate)}
          />
          <MetricCard
            icon={<Sparkles size={16} />}
            label="方案生成完成率"
            value={formatRate(summary.plan.generationCompletionRate)}
          />
          <MetricCard
            icon={<Route size={16} />}
            label="地点识别成功率"
            value={formatRate(summary.input.placeResolveRate)}
          />
          <MetricCard
            icon={<LogIn size={16} />}
            label="登录成功率"
            value={formatRate(summary.login.loginSuccessRate)}
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-4 p-5">
            <h2 className="text-xl font-semibold">登录漏斗</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <MetricCard
                icon={<Activity size={16} />}
                label="访问登录页"
                value={summary.login.loginPageViews}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="发送验证码"
                value={summary.login.verificationCodeRequests}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="登录成功"
                value={summary.login.loginSuccesses}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="登录失败"
                value={summary.login.loginFailures}
              />
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="text-xl font-semibold">输入链路</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <MetricCard
                icon={<Activity size={16} />}
                label="档案开始填写"
                value={summary.input.profileStarted}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="档案完成率"
                value={formatRate(summary.input.profileCompletionRate)}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="地点输入"
                value={summary.input.placeInput}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="地点识别失败"
                value={summary.input.placeFailed}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="单品选择完成"
                value={summary.input.wardrobeCompleted}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="拍照目标完成"
                value={summary.input.photoGoalCompleted}
              />
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="text-xl font-semibold">方案链路</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <MetricCard
                icon={<Activity size={16} />}
                label="开始生成"
                value={summary.plan.generationStarted}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="生成成功"
                value={summary.plan.generationSucceeded}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="生成失败"
                value={summary.plan.generationFailed}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="查看方案"
                value={summary.plan.planViewed}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="调整次数"
                value={summary.plan.planAdjusted}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="收藏次数"
                value={summary.plan.planFavorited}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="满意反馈数"
                value={summary.plan.satisfactionSubmitted}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="满意率"
                value={formatRate(summary.plan.positiveSatisfactionRate)}
              />
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <h2 className="text-xl font-semibold">北极星行为</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <MetricCard
                icon={<Activity size={16} />}
                label="生成方案数"
                value={summary.northStar.generatedPlanCount}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="导出清单"
                value={summary.northStar.checklistExportedCount}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="生成分享链接"
                value={summary.northStar.shareLinkCreatedCount}
              />
              <MetricCard
                icon={<Activity size={16} />}
                label="打开分享链接"
                value={summary.northStar.shareLinkOpenedCount}
              />
            </div>
          </Card>
        </section>
      </div>
    </main>
  );
}
