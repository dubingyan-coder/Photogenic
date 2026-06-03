import { spawnSync } from "node:child_process";
import path from "node:path";

const rootDir = process.cwd();
const apiDir = path.join(rootDir, "apps", "api");
const env = {
  ...process.env,
  UV_CACHE_DIR: path.join(rootDir, ".uv-cache"),
  PYTHONUTF8: "1",
  PYTHONIOENCODING: "utf-8",
};

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: apiDir,
    env,
    stdio: "inherit",
    shell: false,
  });

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run("uv", ["run", "ruff", "check", "app"]);
run("uv", ["run", "pytest"]);
