# Photogenic

出行地点出片方案推荐 Web 应用。

## 技术栈

- 前端：Next.js + TypeScript + Tailwind CSS v4 + shadcn/ui
- 后端：FastAPI + Pydantic
- 包管理：前端 npm，后端 uv
- 测试：Vitest、Playwright、pytest
- 部署：前端 Vercel，后端 Render

## 目录

```text
apps/web   Next.js 前端
apps/api   FastAPI 后端
docs        PRD 与任务文档
```

## 本地运行

前端：

```bash
cd apps/web
npm install
npm run dev
```

后端：

```bash
cd apps/api
uv sync
uv run fastapi dev app/main.py
```

## 发布前检查

```bash
npm run release:preflight
```

该命令会依次运行部署配置检查、前端检查、后端检查和本地生产 smoke。也可以拆开执行：

```bash
npm run check
npm run smoke:local
```

`smoke:local` 会启动本地生产前端和后端，检查首页、隐私政策、用户协议和 `/health`。
