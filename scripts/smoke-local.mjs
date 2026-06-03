import { spawn, spawnSync } from "node:child_process";
import path from "node:path";

const rootDir = process.cwd();
const webDir = path.join(rootDir, "apps", "web");
const apiDir = path.join(rootDir, "apps", "api");
const frontendUrl = process.env.FRONTEND_URL ?? "http://127.0.0.1:3000";
const apiBaseUrl = process.env.API_BASE_URL ?? "http://127.0.0.1:8000";

const processes = [];

function startProcess(name, command, args, options) {
  const logs = [];
  const child = spawn(command, args, {
    ...options,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  child.stdout.on("data", (chunk) => logs.push(chunk.toString()));
  child.stderr.on("data", (chunk) => logs.push(chunk.toString()));
  child.on("exit", (code) => {
    if (code !== null && code !== 0) {
      logs.push(`${name} 已退出，退出码：${code}\n`);
    }
  });

  processes.push({ child, logs, name });
}

function stopProcess(child) {
  if (child.exitCode !== null || child.killed) {
    return;
  }

  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], {
      stdio: "ignore",
    });
    return;
  }

  child.kill("SIGTERM");
}

function closeProcessHandles(child) {
  child.stdout?.destroy();
  child.stderr?.destroy();
  child.stdin?.destroy();
  child.unref();
}

async function waitForUrl(name, url, attempts = 60) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, { redirect: "follow" });
      if (response.ok) {
        return;
      }
    } catch {
      // 服务启动期间连接失败是正常状态，继续等待。
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  throw new Error(`${name} 未在预期时间内就绪：${url}`);
}

async function checkEndpoint(check) {
  const response = await fetch(check.url, { redirect: "follow" });
  if (!response.ok) {
    throw new Error(`${check.name} 返回 ${response.status}`);
  }

  if (check.expectJsonStatus) {
    const payload = await response.json();
    const status = payload?.data?.status;
    if (status !== check.expectJsonStatus) {
      throw new Error(`${check.name} 健康状态异常：${status ?? "空"}`);
    }
  }

  console.log(`通过：${check.name} ${check.url}`);
}

async function main() {
  const nextCli = path.join(webDir, "node_modules", "next", "dist", "bin", "next");

  startProcess("前端服务", process.execPath, [nextCli, "start", "-H", "127.0.0.1", "-p", "3000"], {
    cwd: webDir,
    env: process.env,
  });

  startProcess(
    "后端服务",
    "uv",
    ["run", "fastapi", "run", "app/main.py", "--host", "127.0.0.1", "--port", "8000"],
    {
      cwd: apiDir,
      env: {
        ...process.env,
        UV_CACHE_DIR: path.join(rootDir, ".uv-cache"),
        PYTHONUTF8: "1",
        PYTHONIOENCODING: "utf-8",
      },
    },
  );

  try {
    await waitForUrl("前端服务", frontendUrl);
    await waitForUrl("后端服务", new URL("/health", apiBaseUrl).toString());

    const checks = [
      { name: "前端首页", url: frontendUrl },
      { name: "前端隐私政策页", url: new URL("/privacy", frontendUrl).toString() },
      { name: "前端用户协议页", url: new URL("/terms", frontendUrl).toString() },
      {
        name: "后端健康检查",
        url: new URL("/health", apiBaseUrl).toString(),
        expectJsonStatus: "ok",
      },
    ];

    for (const check of checks) {
      await checkEndpoint(check);
    }

    console.log("本地 smoke 检查通过。");
  } catch (error) {
    for (const processInfo of processes) {
      const output = processInfo.logs.join("").trim();
      if (output) {
        console.error(`\n${processInfo.name}日志：\n${output}`);
      }
    }

    throw error;
  } finally {
    for (const processInfo of processes) {
      stopProcess(processInfo.child);
      closeProcessHandles(processInfo.child);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
