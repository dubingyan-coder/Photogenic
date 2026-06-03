# 测试环境验收记录

日期：待填写

前端地址：待填写

后端地址：待填写

## 自动检查

- [ ] `npm run deploy:check-config`
- [ ] `npm run deploy:check-env`
- [ ] `npm run check:web`
- [ ] `npm run check:api`
- [ ] `npm run smoke:local`
- [ ] `npm run smoke:test`
- [ ] GitHub Actions `Smoke` workflow

## T22.2 测试环境验收

- [ ] 首次用户完整流程：登录、填写档案、输入地点、选择单品、选择拍照目标、生成方案、导出或分享清单
- [ ] 老用户完整流程：登录、复用档案、输入新地点、生成方案、收藏或查看历史
- [ ] 分享流程：生成分享链接、打开只读分享页、确认不展示用户隐私档案
- [ ] 方案调整流程：预设调整、自然语言调整、一键替换雷区
- [ ] 埋点上报：登录、地点识别、方案生成、导出清单、分享链接、打开分享页

## 观察项

- [ ] 首页、隐私政策页、用户协议页可访问
- [ ] 后端 `/health` 正常
- [ ] 前端生产环境 API 地址指向测试后端
- [ ] 后端 CORS 只允许测试前端域名和必要本地域名
- [ ] 生成失败、图片失败、外链失败时有兜底提示

## 阻塞问题

| 问题   | 严重程度 | 负责人 | 状态   |
| ------ | -------- | ------ | ------ |
| 待填写 | 待填写   | 待填写 | 待填写 |

---

## 本地发布前预验收记录

日期：2026-06-03

前端地址：http://127.0.0.1:3000

后端地址：http://127.0.0.1:8000

### 自动检查结果

- [x] `npm.cmd run release:preflight`
- [x] `npm.cmd run deploy:check-config`
- [x] `npm.cmd --prefix apps/web exec vitest -- --run --root D:/Photogenic/apps/web`
- [x] `npm.cmd --prefix apps/web run build`
- [x] `npm.cmd run check:api`
- [x] `npm.cmd run smoke:local`

### Smoke 覆盖

- [x] 前端首页可访问
- [x] 前端隐私政策页可访问
- [x] 前端用户协议页可访问
- [x] 后端 `/health` 返回 `data.status=ok`

### 注意事项

- PowerShell 当前执行策略会拦截 `npm.ps1`，Windows 本地建议使用 `npm.cmd` 执行发布检查命令。
- `release:preflight` 已验证可在 Windows 环境下调用 `npm.cmd` 串起完整发布前预检。

### 未完成项

- [ ] 部署后的 `npm run deploy:check-env`
- [ ] 部署后的 `npm run smoke:test`
- [ ] 部署后的 GitHub Actions `Smoke` workflow
- [ ] 测试环境首次用户完整流程
- [ ] 测试环境老用户完整流程
- [ ] 测试环境分享流程
- [ ] 测试环境方案调整流程
- [ ] 测试环境埋点上报验证

### 阻塞说明

真实测试环境部署、第三方服务密钥配置和部署后完整链路验收需要 Vercel / Render 项目权限及对应测试环境地址。

---

日期：2026-06-02

前端地址：http://127.0.0.1:3000

后端地址：http://127.0.0.1:8000

### 自动检查结果

- [x] `npm run deploy:check-config`
- [x] `npm run deploy:check-env`（使用本地构造的测试环境变量完成脚本自检）
- [x] `npm run check`
- [x] `npm run smoke:local`

### Smoke 覆盖

- [x] 前端首页可访问
- [x] 前端隐私政策页可访问
- [x] 前端用户协议页可访问
- [x] 后端 `/health` 返回 `data.status=ok`

### 未完成项

- [ ] 部署后的 `npm run smoke:test`
- [ ] 部署后的 GitHub Actions `Smoke` workflow
- [ ] 按 `docs/monitoring-runbook.md` 记录测试环境问题和反馈
- [ ] 测试环境首次用户完整流程
- [ ] 测试环境老用户完整流程
- [ ] 测试环境分享流程
- [ ] 测试环境方案调整流程
- [ ] 测试环境埋点上报验证

### 阻塞说明

真实测试环境部署、第三方服务密钥配置和部署后完整链路验收需要 Vercel / Render 项目权限及对应测试环境地址。
