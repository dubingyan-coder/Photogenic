const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:3000";
const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:8000";
const timeoutMs = Number(process.env.SMOKE_TIMEOUT_MS ?? 10000);

function buildUrl(path, baseUrl) {
  try {
    return new URL(path, baseUrl).toString();
  } catch {
    throw new Error(`地址无效：${baseUrl}`);
  }
}

const checks = [
  { name: "前端首页", url: frontendUrl },
  { name: "前端隐私政策页", url: buildUrl("/privacy", frontendUrl) },
  { name: "前端用户协议页", url: buildUrl("/terms", frontendUrl) },
  { name: "后端健康检查", url: buildUrl("/health", apiBaseUrl), expectJsonStatus: "ok" },
];

async function checkEndpoint(check) {
  const response = await fetch(check.url, {
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });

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

for (const check of checks) {
  await checkEndpoint(check);
}

console.log("测试环境 smoke 检查通过。");
