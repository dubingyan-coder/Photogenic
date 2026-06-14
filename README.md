# Photogenic

出行地点出片方案推荐 Web 应用 — 一个全栈 AI 作品集项目。

用户输入具体出行地点（咖啡店、展览、街区、餐厅等），系统结合地点信息、用户个人档案、已有单品和拍照目标，通过 AI 生成完整出片方案，包括穿搭、妆容、发型、拍照姿势、机位构图等。

## 项目亮点

- **完整的 AI 产品链路**：登录 → 个人档案 → 地点输入 → 单品选择 → 拍照目标 → AI 生成方案 → 调整 → 导出分享
- **响应式双端设计**：桌面端工作台布局 + 移动端纵向卡片流
- **AI 安全架构**：规则/模板 + AI 填充 + JSON Schema 校验 + 兜底模板，确保输出稳定可控
- **可替换服务层**：AI、POI、天气、图片等第三方服务均通过抽象接口接入，不绑定具体供应商
- **完整的前端状态管理**：localStorage 封装层，包含登录态、档案、方案历史、收藏、分享等
- **工程化完整**：CI/CD（GitHub Actions）、单元测试（Vitest + pytest）、E2E 测试（Playwright）、代码质量（ESLint + Ruff + Prettier）

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | Next.js (App Router) + TypeScript |
| UI | Tailwind CSS v4 + shadcn/ui |
| 后端框架 | FastAPI + Pydantic v2 |
| 数据存储 | 前端 localStorage（封装层） |
| 测试 | Vitest + Playwright / pytest + httpx |
| 代码质量 | ESLint + Prettier / Ruff |
| 包管理 | npm / uv |
| CI | GitHub Actions |

## 项目结构

```text
apps/web        Next.js 前端（14 个页面、组件库、hooks、API Client、埋点）
apps/api        FastAPI 后端（11 个 API 路由、10 个服务模块、测试）
docs            PRD、实施计划、验收记录
scripts         本地开发与检查脚本
```

## 本地运行

### 环境要求

- Node.js 22+
- Python 3.11+
- npm
- uv（Python 包管理器）

### 启动前端

```bash
cd apps/web
npm install
npm run dev
```

前端默认运行在 http://localhost:3000

### 启动后端

```bash
cd apps/api
uv sync
uv run fastapi dev app/main.py
```

后端默认运行在 http://localhost:8000

Windows PowerShell 如遇到编码问题：

```powershell
$env:UV_CACHE_DIR="D:\Photogenic\.uv-cache"
$env:PYTHONUTF8="1"
$env:PYTHONIOENCODING="utf-8"
uv run fastapi dev app/main.py
```

### 前后端联调

前端通过环境变量配置后端地址，在 `apps/web/.env` 中设置：

```text
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

## 本地检查

```bash
# 格式检查
npm run format

# 完整检查（前端构建 + 后端测试）
npm run check

# 本地预检（包含生产模式 smoke 测试）
npm run preflight

# 仅 smoke 检查（不启动服务）
npm run smoke
```

## 测试

```bash
# 前端单元测试
cd apps/web && npm test

# 前端 E2E 测试
cd apps/web && npm run test:e2e

# 后端测试
cd apps/api && uv run pytest
```

## MVP 功能范围

**已实现：**
- 手机号 / 邮箱登录
- 个人档案（性别、体型、肤色、风格、雷区等）
- 地点搜索与识别
- 已有单品选择
- 拍照目标选择
- AI 出片方案生成（主推 + 2-3 备选）
- 穿搭 / 妆容 / 发型 / 姿势 / 机位 / 拍摄指导
- AI 参考图与外部教程卡片
- 方案调整（预设 + 自然语言）
- 准备清单导出与分享链接
- 历史方案与收藏
- 完整数据埋点
- 隐私合规（档案授权、分享只读）
- 所有关键路径的错误兜底

**MVP 不包含：**
- 微信登录、独立衣橱管理、站内提醒、电商链接、独立后台、数据库

## 关于本项目

这是一个 **本地展示项目**，用于展示全栈产品开发能力。项目覆盖了从 PRD、信息架构、数据模型设计到前后端实现、测试、合规检查的完整产品研发流程。
