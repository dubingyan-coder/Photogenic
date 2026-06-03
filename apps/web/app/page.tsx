"use client";

import {
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardList,
  FileText,
  Heart,
  History,
  LogOut,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserRound,
  WandSparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StepList } from "@/components/ui/step-list";
import { clearSession, logoutSession, readSession, type UserSession } from "@/lib/auth";

const steps = ["登录", "完善档案", "选择地点", "选择单品", "选择目标", "生成并分享"];

const modules = [
  { title: "地点识别", detail: "读取风格、光线、机位和营业信息", icon: MapPin },
  { title: "穿搭妆发", detail: "结合档案、已有单品和拍照目标生成建议", icon: Sparkles },
  { title: "姿势机位", detail: "给出动作、构图、表情和同伴拍摄指导", icon: Camera },
  { title: "准备清单", detail: "支持复制、下载和生成只读分享链接", icon: ClipboardList },
];

const quickLinks = [
  { href: "/profile", label: "个人档案", icon: UserRound },
  { href: "/place", label: "输入地点", icon: MapPin },
  { href: "/wardrobe", label: "已有单品", icon: CheckCircle2 },
  { href: "/photo-goal", label: "拍照目标", icon: Sparkles },
  { href: "/plan", label: "生成方案", icon: WandSparkles },
  { href: "/history", label: "历史方案", icon: History },
  { href: "/favorites", label: "收藏夹", icon: Heart },
  { href: "/metrics", label: "数据指标", icon: BarChart3 },
];

export default function HomePage() {
  const [session, setSession] = useState<UserSession | null>(null);

  useEffect(() => {
    queueMicrotask(() => setSession(readSession()));
  }, []);

  async function handleLogout() {
    const current = readSession();
    if (current) {
      await logoutSession(current.refresh_token).catch(() => undefined);
    }
    clearSession();
    setSession(null);
  }

  return (
    <main className="min-h-screen bg-[#fafafa] text-[#171717]">
      <div className="mx-auto grid min-h-screen w-full max-w-7xl grid-cols-1 lg:grid-cols-[360px_1fr]">
        <aside className="border-b border-[#e5e5e5] bg-white p-5 lg:border-b-0 lg:border-r lg:p-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#111827] text-white">
              <Camera size={18} />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold">Photogenic</h1>
              <p className="break-words text-sm text-[#737373]">出行地点出片方案推荐</p>
            </div>
          </div>

          <section className="mt-8 space-y-3">
            <h2 className="text-sm font-medium text-[#525252]">生成流程</h2>
            <StepList steps={steps} />
          </section>

          <section className="mt-8 space-y-3">
            <h2 className="text-sm font-medium text-[#525252]">合规入口</h2>
            <div className="grid gap-2">
              <Button asChild variant="secondary" className="justify-start">
                <Link href="/privacy">
                  <ShieldCheck size={16} /> 隐私政策
                </Link>
              </Button>
              <Button asChild variant="secondary" className="justify-start">
                <Link href="/terms">
                  <FileText size={16} /> 用户协议
                </Link>
              </Button>
            </div>
          </section>
        </aside>

        <section className="space-y-5 p-5 lg:p-8">
          <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
            <section className="space-y-5">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium text-[#4f46e5]">
                  <Sparkles size={16} /> MVP 工作台
                </p>
                <h2 className="mt-3 max-w-3xl text-3xl font-semibold leading-tight lg:text-5xl">
                  输入出行地点，生成可执行的出片准备方案
                </h2>
                <p className="mt-4 max-w-2xl text-sm leading-6 text-[#525252] lg:text-base">
                  从个人档案、已有单品、拍照目标到穿搭妆发、机位姿势和分享清单，完整链路已经接入
                  mock API 与本地存储，可用于 MVP 试运行。
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {modules.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Card key={item.title} className="min-h-36 p-4">
                      <Icon className="text-[#4f46e5]" size={20} />
                      <h3 className="mt-3 text-base font-semibold">{item.title}</h3>
                      <p className="mt-2 break-words text-sm leading-6 text-[#737373]">
                        {item.detail}
                      </p>
                    </Card>
                  );
                })}
              </div>
            </section>

            <Card className="space-y-5 p-5 lg:p-6">
              <div>
                <p className="text-sm font-medium text-[#4f46e5]">
                  {session ? "已登录" : "开始使用"}
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  {session ? "继续生成本次方案" : "先登录，再进入生成链路"}
                </h2>
                <p className="mt-2 break-words text-sm leading-6 text-[#737373]">
                  {session
                    ? `${session.channel === "phone" ? "手机号" : "邮箱"}：${session.account}`
                    : "手机号或邮箱验证码登录后，可以保存档案、历史方案、收藏和分享快照。"}
                </p>
              </div>

              {session ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {quickLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Button key={item.href} asChild variant="secondary" className="justify-start">
                        <Link href={item.href}>
                          <Icon size={16} /> {item.label}
                        </Link>
                      </Button>
                    );
                  })}
                  <Button variant="secondary" onClick={handleLogout} className="justify-start">
                    <LogOut size={16} /> 退出登录
                  </Button>
                </div>
              ) : (
                <Button asChild className="w-full">
                  <Link href="/login">
                    <UserRound size={16} /> 登录 / 注册
                  </Link>
                </Button>
              )}
            </Card>
          </div>

          <section className="grid gap-3 lg:grid-cols-3">
            <Card className="p-4">
              <p className="text-sm font-semibold">北极星指标</p>
              <p className="mt-2 text-sm leading-6 text-[#737373]">准备清单导出 / 分享率</p>
            </Card>
            <Card className="p-4">
              <p className="text-sm font-semibold">数据策略</p>
              <p className="mt-2 text-sm leading-6 text-[#737373]">
                MVP 优先使用浏览器 localStorage 和后端 mock 服务。
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-sm font-semibold">分享边界</p>
              <p className="mt-2 text-sm leading-6 text-[#737373]">
                分享页只展示公开方案快照，不暴露个人隐私档案。
              </p>
            </Card>
          </section>
        </section>
      </div>
    </main>
  );
}
