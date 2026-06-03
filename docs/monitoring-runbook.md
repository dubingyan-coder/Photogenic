# Photogenic 上线后监控运行手册

## 目标

上线后优先确认 MVP 核心链路稳定，并观察北极星指标：

- 准备清单导出 / 分享率

辅助观察：

- 错误率
- 登录成功率
- 地点识别成功率
- 方案生成成功率
- 收藏率
- 方案调整次数
- 首批用户反馈

## 监控窗口

### 发布后 0-2 小时

- 每 15 分钟检查一次前端公开地址是否可访问。
- 每 15 分钟检查一次后端 `/health`。
- 至少手动跑一次 GitHub Actions `Smoke` workflow。
- 观察 Vercel 和 Render 部署日志，确认没有启动失败、构建失败或健康检查失败。
- 用测试账号跑通一次：登录、档案、地点、单品、拍照目标、生成方案、导出清单、生成分享链接。

### 发布后 24 小时

- 汇总登录成功率。
- 汇总地点识别成功率。
- 汇总方案生成成功率。
- 汇总准备清单导出 / 分享率。
- 记录前 5 个用户反馈或问题。
- 复查分享页是否没有暴露用户隐私档案。

### 发布后 7 天

- 观察次日 / 7 日留存。
- 统计用户最常用的拍照目标。
- 统计最常见的方案调整按钮。
- 统计生成失败和地点识别失败的输入样本。
- 根据反馈整理 Post-MVP 优先级。

## 建议阈值

| 指标                    | 观察口径                          | 预警阈值 |
| ----------------------- | --------------------------------- | -------- |
| 前端可访问性            | 首页、隐私政策页、用户协议页      | 任一失败 |
| 后端健康检查            | `/health` 返回 `data.status=ok`   | 任一失败 |
| 登录成功率              | 登录成功 / 登录尝试               | 低于 80% |
| 地点识别成功率          | 识别成功 / 地点输入               | 低于 70% |
| 方案生成成功率          | 生成成功 / 生成开始               | 低于 80% |
| 准备清单导出 / 分享率   | 有导出或分享的方案 / 生成成功方案 | 低于 20% |
| 分享页隐私泄露          | 分享页出现用户档案或账号标识      | 任一出现 |
| 过度暴露 / 医疗整形内容 | AI 输出命中内容边界               | 任一出现 |

## 日常检查命令

本地发布前：

```powershell
npm.cmd run check
npm.cmd run smoke:local
```

部署后：

```powershell
$env:FRONTEND_URL="https://your-photogenic-web.vercel.app"
$env:API_BASE_URL="https://your-photogenic-api.onrender.com"
$env:NEXT_PUBLIC_API_BASE_URL=$env:API_BASE_URL
$env:APP_ENV="production"
$env:CORS_ORIGINS=$env:FRONTEND_URL
$env:UPLOAD_STORAGE_MODE="mock"
npm.cmd run deploy:check-env
npm.cmd run smoke:test
```

## 排查入口

- 前端构建和访问异常：Vercel 部署日志、浏览器控制台、`apps/web` 构建输出。
- 后端启动和健康检查异常：Render 服务日志、`render.yaml`、`apps/api/app/main.py`。
- CORS 异常：Render `CORS_ORIGINS`、前端 `NEXT_PUBLIC_API_BASE_URL`。
- 上传异常：`UPLOAD_STORAGE_MODE`、`apps/api/app/api/uploads.py`。
- 方案生成异常：`apps/api/app/api/plans.py`、`apps/api/app/services/plan_service.py`。
- 分享页异常：`apps/web/app/share/[token]/page.tsx`、分享接口响应快照。
- 埋点异常：`apps/web/lib/analytics.ts`、`apps/web/app/metrics/page.tsx`。

## 阻塞问题记录模板

| 时间 | 问题 | 影响范围 | 严重程度 | 当前状态 | 处理人 | 下一步 |
| ---- | ---- | -------- | -------- | -------- | ------ | ------ |
| 待填 | 待填 | 待填     | 待填     | 待填     | 待填   | 待填   |

严重程度建议：

- P0：无法访问、无法登录、无法生成方案、隐私泄露。
- P1：核心链路可用但明显影响导出、分享、收藏或方案调整。
- P2：文案、视觉、个别兜底体验问题。

## 用户反馈记录模板

| 时间 | 用户场景 | 反馈内容 | 关联页面 | 是否阻塞使用 | 后续动作 |
| ---- | -------- | -------- | -------- | ------------ | -------- |
| 待填 | 待填     | 待填     | 待填     | 待填         | 待填     |

优先收集：

- 用户输入的地点类型。
- 用户是否完成准备清单导出或分享。
- 用户是否觉得推荐可执行。
- 用户是否使用方案调整。
- 用户是否愿意下次出行继续使用。
