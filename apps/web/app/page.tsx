import { Camera, CheckCircle2, MapPin, Sparkles } from "lucide-react";

const steps = [
  "填写个人档案",
  "输入地点",
  "选择已有单品",
  "选择拍照目标",
  "生成出片方案",
];

const modules = ["穿搭", "妆容", "发型", "姿势", "机位", "准备清单"];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#fafafa] text-[#171717]">
      <div className="mx-auto grid min-h-screen w-full max-w-7xl grid-cols-1 gap-0 lg:grid-cols-[360px_1fr]">
        <aside className="border-b border-[#e5e5e5] bg-white p-5 lg:border-b-0 lg:border-r lg:p-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#111827] text-white">
              <Camera size={18} />
            </div>
            <div>
              <h1 className="text-lg font-semibold">Photogenic</h1>
              <p className="text-sm text-[#737373]">出行地点出片方案</p>
            </div>
          </div>

          <section className="mt-8 space-y-3">
            <h2 className="text-sm font-medium text-[#525252]">生成流程</h2>
            {steps.map((step, index) => (
              <div key={step} className="flex items-center gap-3 rounded-md border border-[#e5e5e5] bg-[#fafafa] px-3 py-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-medium text-[#525252]">
                  {index + 1}
                </span>
                <span className="text-sm">{step}</span>
              </div>
            ))}
          </section>
        </aside>

        <section className="p-5 lg:p-8">
          <div className="rounded-lg border border-[#e5e5e5] bg-white p-5 shadow-sm lg:p-7">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="flex items-center gap-2 text-sm font-medium text-[#4f46e5]">
                  <Sparkles size={16} /> MVP 骨架已就绪
                </p>
                <h2 className="mt-3 max-w-2xl text-2xl font-semibold lg:text-4xl">
                  根据地点、个人档案和拍照目标生成完整出片方案
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-[#525252] lg:text-base">
                  当前页面是项目初始化后的前端首页占位。后续按 docs/todo.md 逐步实现登录、档案、地点输入、方案生成、调整、分享和收藏。
                </p>
              </div>
              <div className="rounded-md bg-[#eef2ff] px-3 py-2 text-sm text-[#312e81]">
                北极星指标：准备清单导出 / 分享率
              </div>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {modules.map((item) => (
                <div key={item} className="rounded-md border border-[#e5e5e5] bg-[#fafafa] p-4">
                  <CheckCircle2 className="text-[#16a34a]" size={18} />
                  <h3 className="mt-3 font-medium">{item}模块</h3>
                  <p className="mt-2 text-sm leading-6 text-[#737373]">待接入结构化方案数据和响应式组件。</p>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-md border border-dashed border-[#d4d4d4] p-4">
              <p className="flex items-center gap-2 text-sm font-medium">
                <MapPin size={16} /> 下一步建议
              </p>
              <p className="mt-2 text-sm text-[#737373]">先实现 T4-T6 工程基础，再进入登录、个人档案和地点输入链路。</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
