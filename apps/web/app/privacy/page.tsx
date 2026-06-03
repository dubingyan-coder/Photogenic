import { Database, FileText, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const profileFields = [
  "表达倾向、年龄段、身高、体型、肤色、脸型",
  "发长、发色、日常穿衣风格、露肤接受度、妆容熟练度",
  "穿搭雷区、季节地域",
];

const usageRules = [
  "仅用于生成和调整出行地点出片方案。",
  "分享页只展示方案快照，不展示用户个人档案和账号标识。",
  "MVP 阶段优先使用浏览器 localStorage 保存登录态、档案、历史方案、收藏和分享快照。",
  "后端 mock 数据仅用于接口调试，不作为长期数据库。",
];

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#fafafa] px-4 py-6 text-[#171717] lg:px-8">
      <div className="mx-auto w-full max-w-5xl space-y-5">
        <Card className="space-y-4 p-5 lg:p-7">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-1 shrink-0 text-[#4f46e5]" size={22} />
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#4f46e5]">隐私政策</p>
              <h1 className="mt-2 break-words text-2xl font-semibold lg:text-3xl">
                Photogenic 隐私政策
              </h1>
              <p className="mt-3 text-sm leading-6 text-[#525252]">
                本政策说明 Photogenic MVP
                如何收集、使用、保存和删除个人档案信息。版本日期：2026-06-02。
              </p>
            </div>
          </div>
          <Button asChild variant="secondary">
            <Link href="/">返回首页</Link>
          </Button>
        </Card>

        <section className="grid gap-5 lg:grid-cols-2">
          <Card className="space-y-3 p-5">
            <div className="flex items-center gap-2">
              <Database className="text-[#4f46e5]" size={18} />
              <h2 className="text-xl font-semibold">收集范围</h2>
            </div>
            <ul className="space-y-2">
              {profileFields.map((item) => (
                <li key={item} className="break-words text-sm leading-6 text-[#525252]">
                  {item}
                </li>
              ))}
            </ul>
            <p className="text-sm leading-6 text-[#737373]">
              不会要求填写真实姓名、身份证号、精确住址或与推荐无关的信息。
            </p>
          </Card>

          <Card className="space-y-3 p-5">
            <div className="flex items-center gap-2">
              <FileText className="text-[#4f46e5]" size={18} />
              <h2 className="text-xl font-semibold">使用方式</h2>
            </div>
            <ul className="space-y-2">
              {usageRules.map((item) => (
                <li key={item} className="break-words text-sm leading-6 text-[#525252]">
                  {item}
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2">
            <Trash2 className="text-[#4f46e5]" size={18} />
            <h2 className="text-xl font-semibold">编辑与删除</h2>
          </div>
          <p className="text-sm leading-6 text-[#525252]">
            用户可以在个人档案页随时编辑或删除档案。删除后，后续方案生成不再使用已删除档案；已生成分享链接只保留公开方案快照，不包含用户隐私档案字段。
          </p>
        </Card>
      </div>
    </main>
  );
}
