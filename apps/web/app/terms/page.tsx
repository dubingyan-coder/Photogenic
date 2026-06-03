import { ExternalLink, FileText, Sparkles, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const serviceScope = [
  "Photogenic 提供出行地点出片方案推荐，包括穿搭、妆发、姿势、机位、同伴拍摄指导和准备清单。",
  "生成内容为灵感和准备建议，不构成医疗、整形、身材改造、投资或消费强制建议。",
  "购买建议仅限单品类型和预算区间，不提供电商商品链接。",
];

const userResponsibilities = [
  "不要上传或输入违法、侵权、低俗或不适合公开分享的内容。",
  "前往线下地点拍摄时，应遵守地点营业规则、公共秩序和他人肖像权。",
  "分享链接为只读公开链接，请自行判断是否发送给他人。",
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#fafafa] px-4 py-6 text-[#171717] lg:px-8">
      <div className="mx-auto w-full max-w-5xl space-y-5">
        <Card className="space-y-4 p-5 lg:p-7">
          <div className="flex items-start gap-3">
            <FileText className="mt-1 shrink-0 text-[#4f46e5]" size={22} />
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#4f46e5]">用户协议</p>
              <h1 className="mt-2 break-words text-2xl font-semibold lg:text-3xl">
                Photogenic 用户协议
              </h1>
              <p className="mt-3 text-sm leading-6 text-[#525252]">
                使用 Photogenic 即表示你了解并同意本协议。版本日期：2026-06-02。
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
              <Sparkles className="text-[#4f46e5]" size={18} />
              <h2 className="text-xl font-semibold">服务范围</h2>
            </div>
            <ul className="space-y-2">
              {serviceScope.map((item) => (
                <li key={item} className="break-words text-sm leading-6 text-[#525252]">
                  {item}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="space-y-3 p-5">
            <div className="flex items-center gap-2">
              <TriangleAlert className="text-[#4f46e5]" size={18} />
              <h2 className="text-xl font-semibold">用户责任</h2>
            </div>
            <ul className="space-y-2">
              {userResponsibilities.map((item) => (
                <li key={item} className="break-words text-sm leading-6 text-[#525252]">
                  {item}
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2">
            <ExternalLink className="text-[#4f46e5]" size={18} />
            <h2 className="text-xl font-semibold">外部内容</h2>
          </div>
          <p className="text-sm leading-6 text-[#525252]">
            外部教程仅以卡片形式展示标题、封面、平台、创作者名和跳转链接。Photogenic
            不搬运正文或视频内容，也不伪装成平台自有内容。
          </p>
        </Card>
      </div>
    </main>
  );
}
