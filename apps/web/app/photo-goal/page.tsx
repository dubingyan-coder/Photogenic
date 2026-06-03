"use client";

import { Camera, CheckCircle2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/ui/loading-state";
import { SelectableChip } from "@/components/ui/selectable-chip";
import { ApiClientError } from "@/lib/api-client";
import { readSession } from "@/lib/auth";
import { trackEvent, trackPageView } from "@/lib/analytics";
import {
  getCurrentPhotoGoalContextId,
  getPhotoGoalPresets,
  readPhotoGoalFromLocal,
  savePhotoGoalToLocal,
  saveSessionPhotoGoal,
  type PhotoGoalPreset,
} from "@/lib/photo-goal";

export default function PhotoGoalPage() {
  const router = useRouter();
  const [contextId] = useState(() => getCurrentPhotoGoalContextId());
  const [presets, setPresets] = useState<PhotoGoalPreset[]>([]);
  const [selectedPresets, setSelectedPresets] = useState<string[]>(
    () => readPhotoGoalFromLocal(getCurrentPhotoGoalContextId())?.goal.presets ?? [],
  );
  const [customText, setCustomText] = useState(
    () => readPhotoGoalFromLocal(getCurrentPhotoGoalContextId())?.goal.customText ?? "",
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const canSave = useMemo(
    () => selectedPresets.length > 0 || customText.trim().length > 0,
    [customText, selectedPresets.length],
  );

  useEffect(() => {
    trackPageView("/photo-goal");
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }

    getPhotoGoalPresets(session.token)
      .then(setPresets)
      .catch((err) => {
        setError(err instanceof ApiClientError ? err.message : "拍照目标预设读取失败，请稍后再试");
      })
      .finally(() => setLoading(false));
  }, [router]);

  function togglePreset(id: string) {
    setSelectedPresets((current) =>
      current.includes(id) ? current.filter((preset) => preset !== id) : [...current, id],
    );
  }

  async function handleSave() {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }
    if (!canSave) {
      setError("请至少选择一个拍照目标，或写一句本次想拍出的感觉。");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const saved = await saveSessionPhotoGoal(session.token, {
        contextId,
        presets: selectedPresets,
        customText: customText.trim() || undefined,
      });
      savePhotoGoalToLocal(saved);
      trackEvent("photo_goal_completed", {
        context_id: contextId,
        preset_count: selectedPresets.length,
        has_custom_text: Boolean(customText.trim()),
      });
      setSuccess("拍照目标已保存，后续生成方案会围绕这些感觉展开。");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "拍照目标保存失败，请稍后再试");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#fafafa] px-4 py-6 text-[#171717] lg:px-8">
      <div className="mx-auto grid w-full max-w-7xl gap-5 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Camera className="text-[#4f46e5]" size={20} />
              <p className="text-sm font-medium text-[#4f46e5]">T11 拍照目标</p>
            </div>
            <h1 className="mt-3 text-2xl font-semibold">这次想拍出什么感觉</h1>
            <p className="mt-3 text-sm leading-6 text-[#525252]">
              可以多选，也可以用一句话补充。目标会绑定到本次生成上下文，后续方案生成会直接读取。
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <Button onClick={handleSave} disabled={saving || !canSave}>
                {saving ? "保存中" : "保存拍照目标"}
              </Button>
              <Button asChild variant="secondary">
                <Link href="/wardrobe">返回单品</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/plan">查看方案</Link>
              </Button>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold">已选目标</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {selectedPresets.length === 0 && !customText.trim() ? (
                <p className="text-sm text-[#737373]">还没有选择目标。</p>
              ) : (
                presets
                  .filter((preset) => selectedPresets.includes(preset.id))
                  .map((preset) => (
                    <SelectableChip
                      key={preset.id}
                      selected
                      onClick={() => togglePreset(preset.id)}
                    >
                      {preset.label}
                    </SelectableChip>
                  ))
              )}
            </div>
            {customText.trim() ? (
              <p className="mt-3 rounded-md bg-[#f5f5f5] p-3 text-sm leading-6 text-[#525252]">
                {customText}
              </p>
            ) : null}
          </Card>
        </aside>

        <section className="space-y-5">
          {error ? <ErrorState message={error} /> : null}
          {success ? (
            <div className="flex items-center gap-2 rounded-md border border-[#bbf7d0] bg-[#f0fdf4] p-4 text-sm text-[#166534]">
              <CheckCircle2 size={16} /> {success}
            </div>
          ) : null}
          {loading ? <LoadingState label="正在读取拍照目标预设" /> : null}

          <Card className="space-y-4 p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="text-[#4f46e5]" size={18} />
              <h2 className="text-xl font-semibold">预设目标</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => togglePreset(preset.id)}
                  className={`rounded-md border bg-white p-4 text-left transition-colors ${
                    selectedPresets.includes(preset.id)
                      ? "border-[#111827] ring-2 ring-[#111827]/10"
                      : "border-[#e5e5e5] hover:border-[#a3a3a3]"
                  }`}
                >
                  <h3 className="text-sm font-semibold">{preset.label}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#737373]">{preset.description}</p>
                </button>
              ))}
            </div>
          </Card>

          <Card className="space-y-3 p-5">
            <div>
              <h2 className="text-xl font-semibold">自由补充</h2>
              <p className="mt-1 text-sm text-[#737373]">
                例如“想要更像街拍，不要太摆拍”“想突出咖啡店窗边自然光”。
              </p>
            </div>
            <Input
              value={customText}
              onChange={(event) => setCustomText(event.target.value)}
              placeholder="写一句本次想拍出的感觉"
            />
          </Card>
        </section>
      </div>
    </main>
  );
}
