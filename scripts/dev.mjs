import { spawn } from "node:child_process";
import path from "node:path";

const rootDir = process.cwd();
const webDir = path.join(rootDir, "apps", "web");
const apiDir = path.join(rootDir, "apps", "api");

const children = [];

function start(name, command, args, options) {
  const child = spawn(command, args, {
    ...options,
    stdio: "inherit",
    shell: false,
  });

  child.on("error", (err) => {
    console.error(`${name} 启动失败：${err.message}`);
  });

  child.on("exit", (code) => {
    if (code !== null && code !== 0 && !child.killed) {
      console.error(`${name} 异常退出，退出码：${code}`);
    }
  });

  children.push({ name, child });
}

console.log("启动 Photogenic 前后端开发服务...\n");

// 启动后端
const isWindows = process.platform === "win32";
const apiEnv = {
  ...process.env,
  UV_CACHE_DIR: path.join(rootDir, ".uv-cache"),
  PYTHONUTF8: "1",
  PYTHONIOENCODING: "utf-8",
};

start(
  "后端 (FastAPI)",
  "uv",
  ["run", "fastapi", "dev", "app/main.py"],
  { cwd: apiDir, env: apiEnv },
);

// 启动前端
const npmCmd = isWindows ? "npm.cmd" : "npm";

start(
  "前端 (Next.js)",
  npmCmd,
  ["run", "dev"],
  { cwd: webDir, env: process.env },
);

console.log("前端: http://localhost:3000");
console.log("后端: http://localhost:8000");
console.log("后端 API 文档: http://localhost:8000/docs\n");
console.log("按 Ctrl+C 停止所有服务\n");

// 优雅退出
function shutdown() {
  console.log("\n正在停止所有服务...");
  for (const { name, child } of children) {
    if (child.exitCode === null && !child.killed) {
      if (isWindows) {
        spawn("taskkill", ["/pid", String(child.pid), "/t", "/f"], {
          stdio: "ignore",
        });
      } else {
        child.kill("SIGTERM");
      }
      console.log(`已停止 ${name}`);
    }
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
