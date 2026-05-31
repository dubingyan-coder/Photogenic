# Photogenic

出行地点出片方案推荐 Web 应用。

## 技术栈

- 前端：Next.js + TypeScript + Tailwind CSS v4 + shadcn/ui
- 后端：FastAPI + Pydantic
- 包管理：前端 pnpm，后端 uv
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
pnpm install
pnpm dev
```

后端：

```bash
cd apps/api
uv sync
uv run fastapi dev app/main.py
```
