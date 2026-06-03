"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { SelectableChip } from "@/components/ui/selectable-chip";
import { ApiClientError } from "@/lib/api-client";
import { LoginChannel, requestVerificationCode, saveSession, verifyLoginCode } from "@/lib/auth";
import { trackEvent, trackPageView } from "@/lib/analytics";

function labelForChannel(channel: LoginChannel) {
  return channel === "phone" ? "手机号" : "邮箱";
}

export default function LoginPage() {
  const router = useRouter();
  const [channel, setChannel] = useState<LoginChannel>("phone");
  const [account, setAccount] = useState("");
  const [code, setCode] = useState("");
  const [mockCode, setMockCode] = useState("");
  const [error, setError] = useState("");
  const [loadingAction, setLoadingAction] = useState<"code" | "login" | null>(null);

  useEffect(() => {
    trackPageView("/login");
  }, []);

  async function handleRequestCode() {
    setError("");
    setLoadingAction("code");
    trackEvent("verification_code_requested", { channel });
    try {
      const response = await requestVerificationCode(channel, account);
      setMockCode(response.mock_code);
    } catch (err) {
      trackEvent("login_failure", { channel, stage: "request_code" });
      setError(err instanceof ApiClientError ? err.message : "验证码发送失败，请稍后再试");
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoadingAction("login");
    try {
      const session = await verifyLoginCode(channel, account, code);
      saveSession(session);
      trackEvent("login_success", { channel });
      router.push("/");
    } catch (err) {
      trackEvent("login_failure", { channel, stage: "verify_code" });
      setError(err instanceof ApiClientError ? err.message : "登录失败，请检查验证码");
    } finally {
      setLoadingAction(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#fafafa] px-4 py-8 text-[#171717]">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-6 lg:grid-cols-[1fr_420px]">
        <section className="space-y-5">
          <div>
            <p className="text-sm font-medium text-[#4f46e5]">Photogenic</p>
            <h1 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight lg:text-5xl">
              登录后保存档案、历史方案和分享链接
            </h1>
          </div>
          <p className="max-w-2xl text-sm leading-6 text-[#525252] lg:text-base">
            MVP 阶段使用 mock
            验证码登录。你可以通过手机号或邮箱进入产品流程，后续方案会优先保存到本地会话。
          </p>
        </section>

        <Card className="p-5 lg:p-6">
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <h2 className="text-xl font-semibold">登录 / 注册</h2>
              <p className="mt-2 text-sm text-[#737373]">
                验证码固定为 mock 返回值，便于本地开发验证。
              </p>
            </div>

            <div className="flex gap-2">
              <SelectableChip selected={channel === "phone"} onClick={() => setChannel("phone")}>
                手机号
              </SelectableChip>
              <SelectableChip selected={channel === "email"} onClick={() => setChannel("email")}>
                邮箱
              </SelectableChip>
            </div>

            <label className="block space-y-2">
              <span className="text-sm font-medium">{labelForChannel(channel)}</span>
              <Input
                value={account}
                onChange={(event) => setAccount(event.target.value)}
                placeholder={channel === "phone" ? "请输入 11 位手机号" : "请输入邮箱地址"}
                inputMode={channel === "phone" ? "tel" : "email"}
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <label className="block space-y-2">
                <span className="text-sm font-medium">验证码</span>
                <Input
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="请输入验证码"
                  inputMode="numeric"
                />
              </label>
              <Button
                className="self-end"
                variant="secondary"
                disabled={!account || loadingAction !== null}
                onClick={handleRequestCode}
              >
                {loadingAction === "code" ? "发送中" : "获取验证码"}
              </Button>
            </div>

            {mockCode ? (
              <div className="rounded-md bg-[#eef2ff] px-3 py-2 text-sm text-[#312e81]">
                本地 mock 验证码：{mockCode}
              </div>
            ) : null}

            {error ? <ErrorState message={error} /> : null}

            <Button
              type="submit"
              className="w-full"
              disabled={!account || !code || loadingAction !== null}
            >
              {loadingAction === "login" ? "登录中" : "登录并继续"}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
