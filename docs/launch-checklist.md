# Photogenic 上线检查清单

## 必跑命令

- 发布前一键预检：`npm run release:preflight`
- 全量：`npm run check`
- 部署配置：`npm run deploy:check-config`
- 部署环境变量：`npm run deploy:check-env`
- 前端：`cd apps/web && npm run build`
- 前端：`cd apps/web && npm test`
- 前端：`cd apps/web && npm run test:e2e`
- 后端：`cd apps/api && uv run pytest`
- 测试环境 smoke：`npm run smoke:test`

## 环境变量

- 前端配置 `NEXT_PUBLIC_API_BASE_URL`
- 后端配置 `APP_ENV`
- 后端配置 `CORS_ORIGINS`
- 本地部署后 smoke 配置 `FRONTEND_URL`
- 本地部署后 smoke 配置 `API_BASE_URL`
- 真实第三方服务接入后配置 AI、POI、天气、邮件和短信服务端点
- MVP 默认 `UPLOAD_STORAGE_MODE=mock`

## 部署资料

- Vercel 配置：`apps/web/vercel.json`
- Render Blueprint：`render.yaml`
- 测试环境部署说明：`docs/deployment.md`
- 测试环境验收模板：`docs/test-environment-acceptance.md`
- 上线后监控运行手册：`docs/monitoring-runbook.md`

## 合规检查

- 个人档案保存前需要用户明确同意
- 个人档案可以编辑和删除
- 分享页不展示用户个人档案和账号标识
- AI 内容不生成过度暴露、低俗、医疗、整形或身材改造建议
- 外部教程只展示外链卡片，不搬运正文或视频
- 地点图片来源可追溯，用户上传图片限制类型和大小

## 监控与验收

- 在 GitHub Actions 手动运行 `Smoke` workflow，确认公网前端和后端可访问
- 按 `docs/monitoring-runbook.md` 记录发布后 0-2 小时、24 小时和 7 天观察项
- 确认错误监控已启用，生产环境应接入远端上报
- 验证登录成功率、地点识别成功率、方案生成成功率和准备清单导出 / 分享率
- 跑通首次用户完整流程
- 跑通老用户复用档案流程
- 跑通方案生成与调整流程
- 跑通准备清单导出 / 分享流程
- 跑通分享只读页访问流程
