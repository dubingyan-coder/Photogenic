import { spawnSync } from "node:child_process";
import path from "node:path";

const rootDir = process.cwd();
const webDir = path.join(rootDir, "apps", "web");

function run(args) {
  const command = process.platform === "win32" ? "cmd.exe" : "npm";
  const commandArgs = process.platform === "win32" ? ["/c", "npm.cmd", ...args] : args;

  const result = spawnSync(command, commandArgs, {
    cwd: webDir,
    env: process.env,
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

run(["run", "format"]);
run(["run", "lint"]);
run(["run", "typecheck"]);
run(["exec", "vitest", "--", "--run", "--root", webDir.replaceAll("\\", "/")]);
run(["run", "build"]);
