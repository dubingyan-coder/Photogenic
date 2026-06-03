import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const rootDir = process.cwd();

function getArgValue(name) {
  const index = args.indexOf(name);
  if (index === -1) {
    return null;
  }

  return args[index + 1] ?? null;
}

function hasArg(name) {
  return args.includes(name);
}

function loadEnvFile(filePath) {
  if (!filePath) {
    return {};
  }

  const resolvedPath = path.resolve(rootDir, filePath);
  const content = fs.readFileSync(resolvedPath, "utf8");
  const env = {};

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const rawValue = trimmed.slice(separatorIndex + 1).trim();
    env[key] = rawValue.replace(/^["']|["']$/g, "");
  }

  return env;
}

function isValidUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isPublicHttpsUrl(value) {
  if (!isValidUrl(value)) {
    return false;
  }

  const url = new URL(value);
  return url.protocol === "https:" && !["localhost", "127.0.0.1", "0.0.0.0"].includes(url.hostname);
}

function isPlaceholder(value) {
  return /your-|example\.com|localhost|127\.0\.0\.1/i.test(value);
}

function splitCsv(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function pass(message) {
  console.log(`通过：${message}`);
}

function warn(message) {
  console.warn(`提醒：${message}`);
}

function fail(failures, message) {
  failures.push(message);
  console.error(`失败：${message}`);
}

const envFile = getArgValue("--env-file");
const target = getArgValue("--target") ?? "all";
const allowPlaceholder = hasArg("--allow-placeholder");
const env = { ...process.env, ...loadEnvFile(envFile) };
const failures = [];

if (!["all", "web", "api", "smoke"].includes(target)) {
  fail(failures, `未知检查目标：${target}`);
}

if (target === "all" || target === "web") {
  const apiBaseUrl = env.NEXT_PUBLIC_API_BASE_URL;

  if (!apiBaseUrl) {
    fail(failures, "缺少前端环境变量 NEXT_PUBLIC_API_BASE_URL");
  } else if (!isPublicHttpsUrl(apiBaseUrl)) {
    fail(failures, "NEXT_PUBLIC_API_BASE_URL 应使用公网 https 地址");
  } else if (!allowPlaceholder && isPlaceholder(apiBaseUrl)) {
    fail(failures, "NEXT_PUBLIC_API_BASE_URL 仍是占位或本地地址");
  } else {
    pass("前端 API 地址可用于公网部署");
  }
}

if (target === "all" || target === "api") {
  const appEnv = env.APP_ENV;
  const corsOrigins = env.CORS_ORIGINS;
  const uploadStorageMode = env.UPLOAD_STORAGE_MODE;

  if (!appEnv) {
    fail(failures, "缺少后端环境变量 APP_ENV");
  } else {
    if (appEnv !== "production") {
      warn(`APP_ENV 当前为 ${appEnv}，正式部署建议使用 production`);
    }
    pass("后端 APP_ENV 已配置");
  }

  if (!corsOrigins) {
    fail(failures, "缺少后端环境变量 CORS_ORIGINS");
  } else {
    const origins = splitCsv(corsOrigins);
    const invalidOrigins = origins.filter((origin) => !isPublicHttpsUrl(origin));
    const placeholderOrigins = origins.filter((origin) => isPlaceholder(origin));

    if (invalidOrigins.length > 0) {
      fail(failures, `CORS_ORIGINS 包含非公网 https 地址：${invalidOrigins.join(", ")}`);
    } else if (!allowPlaceholder && placeholderOrigins.length > 0) {
      fail(failures, `CORS_ORIGINS 仍包含占位或本地地址：${placeholderOrigins.join(", ")}`);
    } else {
      pass("后端 CORS 来源可用于公网部署");
    }
  }

  if (!uploadStorageMode) {
    fail(failures, "缺少后端环境变量 UPLOAD_STORAGE_MODE");
  } else if (!["mock"].includes(uploadStorageMode)) {
    warn(`UPLOAD_STORAGE_MODE 当前为 ${uploadStorageMode}，MVP 默认使用 mock`);
  } else {
    pass("上传存储模式符合 MVP 部署策略");
  }

  for (const optionalKey of [
    "AI_TEXT_SERVICE_ENDPOINT",
    "AI_IMAGE_SERVICE_ENDPOINT",
    "POI_SERVICE_ENDPOINT",
    "WEATHER_SERVICE_ENDPOINT",
    "EMAIL_SERVICE_ENDPOINT",
    "SMS_SERVICE_ENDPOINT",
  ]) {
    if (!env[optionalKey]) {
      warn(`${optionalKey} 未配置，将继续使用 MVP mock / 兜底能力`);
    }
  }
}

if (target === "all" || target === "smoke") {
  const frontendUrl = env.FRONTEND_URL;
  const apiBaseUrl = env.API_BASE_URL;

  if (!frontendUrl) {
    fail(failures, "缺少 smoke 环境变量 FRONTEND_URL");
  } else if (!isPublicHttpsUrl(frontendUrl)) {
    fail(failures, "FRONTEND_URL 应使用公网 https 地址");
  } else if (!allowPlaceholder && isPlaceholder(frontendUrl)) {
    fail(failures, "FRONTEND_URL 仍是占位或本地地址");
  } else {
    pass("smoke 前端地址可用于公网验收");
  }

  if (!apiBaseUrl) {
    fail(failures, "缺少 smoke 环境变量 API_BASE_URL");
  } else if (!isPublicHttpsUrl(apiBaseUrl)) {
    fail(failures, "API_BASE_URL 应使用公网 https 地址");
  } else if (!allowPlaceholder && isPlaceholder(apiBaseUrl)) {
    fail(failures, "API_BASE_URL 仍是占位或本地地址");
  } else {
    pass("smoke 后端地址可用于公网验收");
  }

  if (frontendUrl && env.CORS_ORIGINS) {
    const origins = splitCsv(env.CORS_ORIGINS);
    if (!origins.includes(frontendUrl)) {
      fail(failures, "CORS_ORIGINS 未包含 FRONTEND_URL，浏览器请求可能被拦截");
    } else {
      pass("后端 CORS 已包含 smoke 前端地址");
    }
  }
}

if (failures.length > 0) {
  console.error(`部署环境检查失败，共 ${failures.length} 项需要处理。`);
  process.exit(1);
}

console.log("部署环境检查通过。");
