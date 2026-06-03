# Photogenic 测试环境部署说明

## 目标环境

- 前端：Vercel，项目根目录选择 `apps/web`
- 后端：Render，使用根目录 `render.yaml` 创建 Blueprint
- 数据库：MVP 不使用数据库
- 对象存储：MVP 默认 `UPLOAD_STORAGE_MODE=mock`，用户上传接口返回 mock 可访问地址
- 第三方服务：MVP 使用可替换服务接口和 mock 数据，真实供应商上线前再配置 endpoint

## 前端 Vercel

1. 在 Vercel 新建项目，导入当前仓库。
2. Root Directory 选择 `apps/web`。
3. Framework 选择 Next.js，构建配置可读取 `apps/web/vercel.json`。
4. 设置环境变量：

```text
NEXT_PUBLIC_API_BASE_URL=https://your-photogenic-api.onrender.com
```

5. 部署后记录前端测试域名，用于后端 CORS。

## 后端 Render

1. 在 Render 创建 Blueprint，并选择仓库根目录的 `render.yaml`。
2. 设置环境变量：

```text
APP_ENV=production
CORS_ORIGINS=https://your-photogenic-web.vercel.app
AI_TEXT_SERVICE_ENDPOINT=
AI_IMAGE_SERVICE_ENDPOINT=
POI_SERVICE_ENDPOINT=
WEATHER_SERVICE_ENDPOINT=
EMAIL_SERVICE_ENDPOINT=
SMS_SERVICE_ENDPOINT=
UPLOAD_STORAGE_MODE=mock
```

3. 部署完成后访问 `/health`，返回 `data.status=ok` 即健康检查通过。
4. 将 Render 后端域名回填到 Vercel 的 `NEXT_PUBLIC_API_BASE_URL`。

## Smoke 检查

本地发布前预验收可执行：

```powershell
npm.cmd run release:preflight
```

如果需要拆分排查，可分别执行：

```powershell
npm run deploy:check-config
npm run check
npm run smoke:local
```

拿到 Vercel / Render 测试环境地址后，先配置本地检查用环境变量：

```powershell
$env:NEXT_PUBLIC_API_BASE_URL="https://your-photogenic-api.onrender.com"
$env:APP_ENV="production"
$env:CORS_ORIGINS="https://your-photogenic-web.vercel.app"
$env:UPLOAD_STORAGE_MODE="mock"
$env:FRONTEND_URL="https://your-photogenic-web.vercel.app"
$env:API_BASE_URL="https://your-photogenic-api.onrender.com"
npm run deploy:check-env
```

部署完成后在本地或 CI 执行：

```powershell
$env:FRONTEND_URL="https://your-photogenic-web.vercel.app"
$env:API_BASE_URL="https://your-photogenic-api.onrender.com"
npm run smoke:test
```

该脚本会检查首页、隐私政策页、用户协议页和后端 `/health`。默认单个请求超时时间为 10 秒，可通过 `SMOKE_TIMEOUT_MS` 调整。

也可以在 GitHub Actions 页面手动运行 `Smoke` workflow，输入 Vercel 前端地址和 Render 后端地址后，云端会依次执行 `npm run deploy:check-env` 和 `npm run smoke:test`。

## 发布前命令

```powershell
npm.cmd run release:preflight
npm run deploy:check-config
npm run deploy:check-env
npm run check:web
npm run check:api
```

如果需要完整检查：

```powershell
npm run check
```

部署后监控和反馈记录见 `docs/monitoring-runbook.md`。
