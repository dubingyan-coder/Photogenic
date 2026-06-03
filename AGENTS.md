# AGENTS.md

## 1. 项目概述

本项目是“出行地点出片方案推荐 Web 应用”。

用户输入一个具体出行地点，例如咖啡店、展览、街区、餐厅等，系统结合地点信息、用户个人档案、本次已有单品和拍照目标，生成完整的出片方案。

核心输出包括：

- 穿搭推荐
- 妆容推荐
- 发型推荐
- 拍照姿势
- 店内 / 店外机位
- 构图和拍摄指导
- 同伴拍摄建议
- 准备清单
- 分享链接

MVP 是响应式 Web 应用：

- 桌面端采用工作台布局
- 移动端采用纵向卡片流布局
- MVP 数据存储以前端 `localStorage` 为主
- 后端 FastAPI 主要提供接口、结构化生成、外部服务代理和 mock 数据能力

MVP 北极星指标：

- 准备清单导出 / 分享率

## 2. MVP 范围

必须包含：

- 手机号 / 邮箱登录
- 个人档案创建、编辑、删除
- 地点输入与识别
- 本次已有单品选择
- 拍照目标选择
- AI 出片方案生成
- AI 参考图与外部教程卡片
- 方案详情页
- 方案调整
- 准备清单导出与分享
- 历史方案与收藏
- 数据埋点
- 测试、合规与上线准备

MVP 不包含：

- 微信登录
- 独立衣橱管理页
- 站内提醒
- 短信 / 微信提醒
- 电商商品链接
- 独立后台管理系统
- 数据库
- 桌面客户端或 App

## 3. 技术栈

### 3.1 前端

- Next.js
- TypeScript
- Tailwind CSS v4
- shadcn/ui
- npm
- Vitest
- Playwright

### 3.2 后端

- FastAPI
- Pydantic
- uv
- pytest

暂不使用：

- SQLAlchemy
- Alembic
- 数据库

### 3.3 数据存储

MVP 阶段以前端 `localStorage` 为主。

建议封装统一的本地存储层，不要在页面组件中直接散落调用 `localStorage`。

本地存储建议承载：

- 登录态 mock 信息
- 用户个人档案
- 本次已有单品
- 拍照目标
- 历史方案
- 收藏方案
- 分享链接对应的只读方案快照

### 3.4 第三方服务

当前不指定具体 AI、地图、POI、天气供应商。

开发时应将这些能力抽象成可替换服务接口：

- AI 文本生成服务
- AI 图片生成服务
- 地点 / POI 查询服务
- 地点图片服务
- 天气服务
- 邮件服务
- 短信服务

不要在业务组件中直接绑定具体供应商 SDK。

## 4. 项目目录结构

根目录：

```text
D:\Photogenic
├── apps
│   ├── web        # Next.js 前端
│   └── api        # FastAPI 后端
├── docs
│   ├── specs.md   # PRD 与产品规范
│   └── todo.md    # 实施计划 / 任务拆解
└── AGENTS.md      # 项目代理说明
```

## 5. 主要文档位置

- `docs/specs.md`：主要 PRD、产品规范、核心功能、用户流程、技术方向
- `docs/todo.md`：实施计划、任务拆解、依赖关系、开发顺序
- `AGENTS.md`：本文件，定义项目结构、技术栈、运行方式、开发规则和协作约束

开发前必须先阅读：

1. `AGENTS.md`
2. `docs/specs.md`
3. `docs/todo.md`

如果实现内容与 PRD 或任务计划冲突，先确认需求，不要擅自扩大范围。

## 6. 主要源代码位置

### 6.1 前端源码

前端目录：

```text
apps/web
├── app              # Next.js App Router 页面与布局
├── components       # 通用组件和业务组件
├── lib              # API client、工具函数、localStorage 封装
├── types            # TypeScript 类型定义
├── hooks            # React hooks
├── styles           # 全局样式
└── tests            # 前端测试
```

建议职责：

- `apps/web/app`：路由、页面、布局、加载状态、错误边界
- `apps/web/components`：UI 组件和业务模块组件
- `apps/web/lib`：API 请求、本地存储、格式化、校验、工具函数
- `apps/web/types`：用户档案、地点、方案、清单、分享等类型
- `apps/web/hooks`：复用状态逻辑，例如登录态、方案生成轮询、本地存储读取
- `apps/web/styles`：全局样式和 Tailwind 入口
- `apps/web/tests`：Vitest 和组件测试

### 6.2 后端源码

后端目录：

```text
apps/api
├── app
│   ├── main.py          # FastAPI 入口
│   ├── api              # 路由
│   ├── schemas          # Pydantic 模型
│   ├── services         # AI / POI / 方案生成等服务层
│   ├── core             # 配置、日志、错误处理
│   └── tests            # 后端测试
├── pyproject.toml
└── README.md
```

建议职责：

- `apps/api/app/main.py`：FastAPI 应用入口
- `apps/api/app/api`：接口路由，例如认证、地点、方案、分享
- `apps/api/app/schemas`：Pydantic 请求和响应模型
- `apps/api/app/services`：AI、POI、图片、教程卡片、方案生成等服务逻辑
- `apps/api/app/core`：配置、日志、异常、通用响应
- `apps/api/app/tests`：pytest 测试

## 7. 安装方法

### 7.1 前端安装

```bash
cd apps/web
npm install
```

### 7.2 后端安装

```bash
cd apps/api
uv sync
```

## 8. 本地运行方法

### 8.1 运行前端

```bash
cd apps/web
npm run dev
```

默认本地地址通常为：

```text
http://localhost:3000
```

### 8.2 运行后端

```bash
cd apps/api
uv run fastapi dev app/main.py
```

Windows PowerShell 如遇到 `uv cache` 权限问题或 FastAPI CLI 输出 Unicode 导致 GBK 编码错误，可先设置：

```powershell
$env:UV_CACHE_DIR="D:\Photogenic\.uv-cache"
$env:PYTHONUTF8="1"
$env:PYTHONIOENCODING="utf-8"
uv run fastapi dev app/main.py
```

默认本地地址通常为：

```text
http://localhost:8000
```

### 8.3 前后端联调

前端应通过环境变量配置后端 API 地址。

建议前端环境变量示例：

```text
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

不要在业务代码中硬编码生产 API 地址。

## 9. 测试方法

### 9.1 前端单元 / 组件测试

```bash
cd apps/web
npm test
```

### 9.2 前端端到端测试

```bash
cd apps/web
npm run test:e2e
```

### 9.3 前端构建检查

```bash
cd apps/web
npm run build
```

### 9.4 后端测试

```bash
cd apps/api
uv run pytest
```

## 10. 部署方法

### 10.1 前端部署

前端部署到 Vercel。

部署要求：

- 设置前端环境变量
- 配置后端 API 地址
- 确认生产构建通过
- 确认响应式页面在桌面端和移动端可用

上线前至少运行：

```bash
cd apps/web
npm run build
npm test
npm run test:e2e
```

### 10.2 后端部署

后端部署到 Render。

部署要求：

- 配置 Python 运行环境
- 配置 `uv` 或等价依赖安装方式
- 设置后端环境变量
- 配置 CORS，允许前端生产域名访问
- 配置健康检查接口

上线前至少运行：

```bash
cd apps/api
uv sync
uv run pytest
```

### 10.3 环境变量

不要提交真实密钥。

应提供示例文件：

- `apps/web/.env.example`
- `apps/api/.env.example`

可能需要的环境变量：

```text
# 前端
NEXT_PUBLIC_API_BASE_URL=

# 后端
APP_ENV=
CORS_ORIGINS=
AI_TEXT_SERVICE_ENDPOINT=
AI_IMAGE_SERVICE_ENDPOINT=
POI_SERVICE_ENDPOINT=
WEATHER_SERVICE_ENDPOINT=
EMAIL_SERVICE_ENDPOINT=
SMS_SERVICE_ENDPOINT=
```

具体第三方供应商暂不固定，因此变量名可以根据实际服务调整，但必须保留示例文件。

## 11. 开发规则

### 11.1 通用规则

- 每次开发前先确认当前任务 ID 和依赖任务是否已完成。
- 不允许跳过依赖直接实现后续任务。
- 不允许引入 PRD 外的大功能，除非用户明确要求。
- 优先打通完整用户链路，再补充局部体验。
- 涉及产品范围变化时，必须同步更新 `docs/specs.md` 和 `docs/todo.md`。
- 涉及项目结构、命令、技术栈变化时，必须同步更新 `AGENTS.md`。

### 11.2 前端规则

- 使用 Next.js + TypeScript。
- 使用 Tailwind CSS v4 + shadcn/ui。
- 页面必须支持桌面端和移动端。
- 桌面端采用工作台布局。
- 移动端采用卡片流布局。
- 不做营销型落地页，首屏应服务真实产品使用流程。
- 文本不能溢出、遮挡或重叠。
- 图片必须有稳定比例和失败占位。
- 关键操作按钮在移动端必须易点击。
- 本地存储逻辑必须封装在 `lib` 中，不要散落在组件里。

### 11.3 后端规则

- 使用 FastAPI + Pydantic。
- 暂不引入数据库、SQLAlchemy、Alembic。
- API 需要统一响应结构。
- API 需要统一错误处理。
- 外部服务调用必须通过 `services` 层封装。
- AI、POI、天气、图片等供应商必须可替换。
- 分享页相关接口只能返回只读公开数据，不能暴露用户隐私档案。
- 文件上传必须限制类型和大小。

## 12. AI 生成规则

AI 生成必须采用“规则 / 模板 + AI 组合”：

- 先定义稳定 JSON Schema。
- 再让 AI 填充具体内容。
- 输出必须经过结构校验。
- 结构缺失时必须修复或使用兜底模板。
- AI 失败时展示友好提示，并支持一键重试。
- 图片生成失败不能阻塞文字方案展示。

AI 输出必须包含：

- 1 套主推完整方案
- 2-3 个备选方案
- 穿搭推荐
- 妆容推荐
- 发型推荐
- 姿势与机位推荐
- 同伴拍摄指导
- 准备清单

内容边界：

- 不生成过度暴露或低俗内容。
- 不生成医疗建议。
- 不生成整形建议。
- 不生成身材改造类建议。
- 必须避开用户明确填写的穿搭雷区。

## 13. 外部内容规则

外部教程和平台内容只能以外链卡片形式展示。

允许展示：

- 标题
- 封面
- 平台
- 博主名
- 跳转链接

禁止：

- 搬运正文
- 搬运视频
- 复制完整教程
- 伪装成平台自有内容

地点图片优先使用授权图片，允许用户上传补充。

## 14. 指标和埋点规则

MVP 北极星指标：

- 准备清单导出 / 分享率

必须埋点的辅助指标：

- 注册转化率
- 档案完成率
- 地点输入成功率
- 方案生成完成率
- 方案满意度
- 迭代调整次数
- 分享率
- 收藏率
- 次日 / 7 日留存

关键事件至少包括：

- 登录成功 / 失败
- 档案开始填写 / 完成
- 地点输入 / 识别成功 / 识别失败
- 单品选择完成
- 拍照目标选择完成
- 方案开始生成 / 生成成功 / 生成失败
- 方案调整
- 收藏方案
- 导出准备清单
- 生成分享链接
- 打开分享链接

## 15. 测试要求

必须覆盖：

- 登录流程
- 个人档案创建、编辑、删除
- 地点识别和失败兜底
- AI 输出结构校验
- AI 失败兜底
- 图片失败兜底
- 外部链接失败兜底
- 方案调整
- 分享只读权限
- 历史方案和收藏
- 桌面端和移动端响应式布局

上线前必须完成完整链路验收：

1. 首次用户完整流程
2. 老用户复用档案流程
3. 方案生成与调整流程
4. 准备清单导出 / 分享流程
5. 分享只读页访问流程

## 16. 合规要求

必须满足：

- 保存个人档案前需要用户明确同意。
- 用户可以编辑和删除个人档案。
- 只保存推荐所需字段。
- 分享页不得暴露用户隐私档案。
- AI 内容必须遵守内容边界。
- 外部教程只展示外链卡片。
- 地点图片来源需要可追溯或由用户上传。

## 17. 开发完成标准

一个任务只有同时满足以下条件才算完成：

- 功能按 PRD 可用。
- 依赖任务已完成。
- 桌面端和移动端都能正常使用。
- 错误状态和加载状态已处理。
- 关键路径有测试或明确的手动验收记录。
- 涉及用户行为的功能已埋点。
- 涉及隐私、AI、外部内容的功能已满足合规边界。
- 相关命令可以正常运行，或已记录不能运行的原因。

## 18. 语言约定

- 所有回复、思考过程、命令说明、日志输出**必须使用简体中文**，禁止使用英文（代码和技术术语除外）。
- 当你需要解释技术问题、描述操作步骤时，优先使用通俗易懂的中文，必要时可保留关键英文术语。

## 19. 沟通约定

- 每次执行关键操作前，用中文简要说明你的操作目的和步骤，方便理解。
- 遇到文件编码、乱码问题时，优先以 UTF-8 格式读取文件，并在回复中说明处理方式。
