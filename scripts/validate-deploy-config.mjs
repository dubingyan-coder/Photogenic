import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const failures = [];

function readText(relativePath) {
  const absolutePath = path.join(rootDir, relativePath);
  if (!fs.existsSync(absolutePath)) {
    failures.push(`缺少文件：${relativePath}`);
    return "";
  }

  return fs.readFileSync(absolutePath, "utf8");
}

function readJson(relativePath) {
  const content = readText(relativePath);
  if (!content) {
    return null;
  }

  try {
    return JSON.parse(content);
  } catch (error) {
    failures.push(`${relativePath} 不是合法 JSON：${error.message}`);
    return null;
  }
}

function requireEqual(actual, expected, label) {
  if (actual !== expected) {
    failures.push(`${label} 应为 ${expected}，当前为 ${actual ?? "空"}`);
    return;
  }

  console.log(`通过：${label}`);
}

function requireIncludes(content, expected, label, options = {}) {
  if (!content.includes(expected)) {
    failures.push(`${label} 缺少：${expected}`);
    return;
  }

  if (!options.silent) {
    console.log(`通过：${label}`);
  }
}

function checkVercelConfig() {
  const config = readJson("apps/web/vercel.json");
  if (!config) {
    return;
  }

  requireEqual(config.framework, "nextjs", "Vercel framework");
  requireEqual(config.installCommand, "npm ci", "Vercel installCommand");
  requireEqual(config.buildCommand, "npm run build", "Vercel buildCommand");
}

function checkRenderConfig() {
  const content = readText("render.yaml");
  const requiredSnippets = [
    "name: photogenic-api",
    "runtime: python",
    "rootDir: apps/api",
    "uv sync --frozen",
    "uv run fastapi run app/main.py",
    "healthCheckPath: /health",
    "key: APP_ENV",
    "value: production",
    "key: CORS_ORIGINS",
    "key: UPLOAD_STORAGE_MODE",
    "value: mock",
  ];

  for (const snippet of requiredSnippets) {
    requireIncludes(content, snippet, "Render Blueprint", { silent: true });
  }

  console.log("通过：Render Blueprint 关键字段");
}

function checkEnvExamples() {
  const webEnv = readText("apps/web/.env.production.example");
  const apiEnv = readText("apps/api/.env.production.example");

  requireIncludes(webEnv, "NEXT_PUBLIC_API_BASE_URL=", "前端生产环境变量示例");

  for (const key of [
    "APP_ENV=production",
    "CORS_ORIGINS=",
    "AI_TEXT_SERVICE_ENDPOINT=",
    "AI_IMAGE_SERVICE_ENDPOINT=",
    "POI_SERVICE_ENDPOINT=",
    "WEATHER_SERVICE_ENDPOINT=",
    "EMAIL_SERVICE_ENDPOINT=",
    "SMS_SERVICE_ENDPOINT=",
    "UPLOAD_STORAGE_MODE=mock",
  ]) {
    requireIncludes(apiEnv, key, "后端生产环境变量示例", { silent: true });
  }

  console.log("通过：后端生产环境变量示例");
}

function checkSmokeWorkflow() {
  const content = readText(".github/workflows/smoke.yml");
  const requiredSnippets = [
    "workflow_dispatch:",
    "frontend_url:",
    "api_base_url:",
    "FRONTEND_URL:",
    "API_BASE_URL:",
    "NEXT_PUBLIC_API_BASE_URL:",
    "npm run deploy:check-env",
    "npm run smoke:test",
  ];

  for (const snippet of requiredSnippets) {
    requireIncludes(content, snippet, "GitHub Actions Smoke workflow", { silent: true });
  }

  console.log("通过：GitHub Actions Smoke workflow");
}

checkVercelConfig();
checkRenderConfig();
checkEnvExamples();
checkSmokeWorkflow();

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(`失败：${failure}`);
  }
  console.error(`部署配置检查失败，共 ${failures.length} 项需要处理。`);
  process.exit(1);
}

console.log("部署配置检查通过。");
