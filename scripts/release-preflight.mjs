import { spawnSync } from "node:child_process";

const steps = [
  {
    name: "部署配置检查",
    command: ["npm", "run", "deploy:check-config"],
  },
  {
    name: "前端格式、静态检查、类型检查、单元测试和构建",
    command: ["npm", "run", "check:web"],
  },
  {
    name: "后端静态检查和接口测试",
    command: ["npm", "run", "check:api"],
  },
  {
    name: "本地生产 smoke 检查",
    command: ["npm", "run", "smoke:local"],
  },
];

function normalizeCommand(command) {
  if (process.platform !== "win32" || command[0] !== "npm") {
    return command;
  }

  return ["cmd.exe", "/c", "npm.cmd", ...command.slice(1)];
}

for (const step of steps) {
  const command = normalizeCommand(step.command);
  const [bin, ...args] = command;

  console.log(`\n==> ${step.name}`);
  const result = spawnSync(bin, args, {
    cwd: process.cwd(),
    env: process.env,
    shell: false,
    stdio: "inherit",
  });

  if (result.error) {
    console.error(`发布前预检无法执行：${result.error.message}`);
    process.exit(1);
  }

  if (result.status !== 0) {
    console.error(`发布前预检失败：${step.name}`);
    process.exit(result.status ?? 1);
  }
}

console.log("\n发布前预检通过。");
