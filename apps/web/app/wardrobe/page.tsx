"use client";

import { Plus, Shirt, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/ui/loading-state";
import { SelectableChip } from "@/components/ui/selectable-chip";
import { Tag } from "@/components/ui/tag";
import { ApiClientError } from "@/lib/api-client";
import { readSession } from "@/lib/auth";
import { trackEvent, trackPageView } from "@/lib/analytics";
import {
  getCurrentWardrobeContextId,
  getWardrobeCatalog,
  readSessionWardrobeFromLocal,
  saveSessionWardrobe,
  saveSessionWardrobeToLocal,
  type WardrobeCatalog,
  type WardrobeCategory,
  type WardrobeOption,
} from "@/lib/wardrobe";
import type { SessionWardrobeItem } from "@/types/domain";

const categoryLabels: Record<WardrobeCategory, string> = {
  top: "上衣",
  bottom: "下装",
  shoes: "鞋",
  bag: "包",
  accessory: "配饰",
  outerwear: "外套",
  custom: "自定义",
};

const categoryOrder: WardrobeCategory[] = [
  "top",
  "bottom",
  "shoes",
  "bag",
  "accessory",
  "outerwear",
];

function optionToItem(option: WardrobeOption, color?: string): SessionWardrobeItem {
  return {
    id: color ? `${option.id}-${color}` : option.id,
    category: option.category,
    name: option.name,
    color,
    isCustom: false,
  };
}

export default function WardrobePage() {
  const router = useRouter();
  const [catalog, setCatalog] = useState<WardrobeCatalog | null>(null);
  const [contextId] = useState(() => getCurrentWardrobeContextId());
  const [selectedItems, setSelectedItems] = useState<SessionWardrobeItem[]>(
    () => readSessionWardrobeFromLocal(getCurrentWardrobeContextId())?.items ?? [],
  );
  const [selectedColor, setSelectedColor] = useState("");
  const [customName, setCustomName] = useState("");
  const [customColor, setCustomColor] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectedIds = useMemo(() => new Set(selectedItems.map((item) => item.id)), [selectedItems]);

  useEffect(() => {
    trackPageView("/wardrobe");
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }

    getWardrobeCatalog(session.token)
      .then(setCatalog)
      .catch((err) => {
        setError(err instanceof ApiClientError ? err.message : "基础单品库读取失败，请稍后再试");
      })
      .finally(() => setLoading(false));
  }, [router]);

  function toggleOption(option: WardrobeOption) {
    const item = optionToItem(option, selectedColor || option.colors[0]);
    setSelectedItems((current) =>
      current.some((selected) => selected.id === item.id)
        ? current.filter((selected) => selected.id !== item.id)
        : [...current, item],
    );
  }

  function removeItem(id: string) {
    setSelectedItems((current) => current.filter((item) => item.id !== id));
  }

  function addCustomItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = customName.trim();
    if (!name) return;

    const item: SessionWardrobeItem = {
      id: `custom-${crypto.randomUUID()}`,
      category: "custom",
      name,
      color: customColor.trim() || undefined,
      isCustom: true,
    };
    setSelectedItems((current) => [...current, item]);
    setCustomName("");
    setCustomColor("");
  }

  async function persistWardrobe(skipped = false) {
    const session = readSession();
    if (!session) {
      router.push("/login");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const saved = await saveSessionWardrobe(session.token, {
        contextId,
        items: skipped ? [] : selectedItems,
        skipped,
      });
      saveSessionWardrobeToLocal(saved);
      trackEvent("wardrobe_completed", {
        context_id: contextId,
        item_count: saved.items.length,
        skipped,
      });
      setSuccess(
        skipped
          ? "已跳过单品选择，后续推荐会更依赖地点和档案。"
          : "本次可用单品已保存，后续方案会优先使用它们。",
      );
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "保存单品失败，请稍后再试");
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
              <Shirt className="text-[#4f46e5]" size={20} />
              <p className="text-sm font-medium text-[#4f46e5]">T10 本次单品</p>
            </div>
            <h1 className="mt-3 text-2xl font-semibold">选择这次能用的衣物</h1>
            <p className="mt-3 text-sm leading-6 text-[#525252]">
              这里只收集本次生成会用到的单品，不做独立衣橱管理页。
            </p>
            <div className="mt-4 rounded-md bg-[#fff7ed] p-3 text-sm leading-6 text-[#9a3412]">
              可以跳过，但推荐可能更偏通用；填写越具体，后续穿搭替换越稳。
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <Button onClick={() => persistWardrobe(false)} disabled={saving || !contextId}>
                {saving ? "保存中" : "保存单品"}
              </Button>
              <Button
                variant="secondary"
                onClick={() => persistWardrobe(true)}
                disabled={saving || !contextId}
              >
                跳过本步
              </Button>
              <Button asChild variant="secondary">
                <Link href="/place">返回地点</Link>
              </Button>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold">已选单品</h2>
            <div className="mt-3 space-y-2">
              {selectedItems.length === 0 ? (
                <p className="text-sm text-[#737373]">还没有选择单品。</p>
              ) : (
                selectedItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex min-h-10 items-center justify-between gap-2 rounded-md border border-[#e5e5e5] bg-white px-3 py-2 text-sm"
                  >
                    <span className="min-w-0 break-words">
                      {item.color ? `${item.color} ` : ""}
                      {item.name}
                      <span className="ml-2 text-[#737373]">{categoryLabels[item.category]}</span>
                    </span>
                    <button
                      type="button"
                      className="shrink-0 rounded-md p-1 hover:bg-[#f5f5f5]"
                      onClick={() => removeItem(item.id)}
                      aria-label={`删除 ${item.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </Card>
        </aside>

        <section className="space-y-5">
          {error ? <ErrorState message={error} /> : null}
          {success ? (
            <div className="rounded-md border border-[#bbf7d0] bg-[#f0fdf4] p-4 text-sm text-[#166534]">
              {success}
            </div>
          ) : null}
          {loading ? <LoadingState label="正在读取基础单品库" /> : null}

          <Card className="space-y-4 p-5">
            <div>
              <h2 className="text-xl font-semibold">常见颜色</h2>
              <p className="mt-1 text-sm text-[#737373]">
                先点颜色，再选择单品，可快速生成带颜色的本次单品。
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {catalog?.colors.map((color) => (
                <SelectableChip
                  key={color}
                  selected={selectedColor === color}
                  onClick={() => setSelectedColor(selectedColor === color ? "" : color)}
                >
                  {color}
                </SelectableChip>
              ))}
            </div>
          </Card>

          {categoryOrder.map((category) => (
            <Card key={category} className="space-y-4 p-5">
              <h2 className="text-xl font-semibold">{categoryLabels[category]}</h2>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {catalog?.categories[category].map((option) => {
                  const item = optionToItem(option, selectedColor || option.colors[0]);
                  return (
                    <button
                      type="button"
                      key={option.id}
                      onClick={() => toggleOption(option)}
                      className={`rounded-md border bg-white p-4 text-left transition-colors ${
                        selectedIds.has(item.id)
                          ? "border-[#111827] ring-2 ring-[#111827]/10"
                          : "border-[#e5e5e5] hover:border-[#a3a3a3]"
                      }`}
                    >
                      <h3 className="text-sm font-semibold">{option.name}</h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {(selectedColor ? [selectedColor] : option.colors).map((color) => (
                          <Tag key={color} className="bg-[#f5f5f5] text-[#404040]">
                            {color}
                          </Tag>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          ))}

          <Card className="space-y-4 p-5">
            <div>
              <h2 className="text-xl font-semibold">自由补充特殊单品</h2>
              <p className="mt-1 text-sm text-[#737373]">
                比如“奶油色贝雷帽”“银色链条包”，后续调整方案时也能复用。
              </p>
            </div>
            <form className="grid gap-3 sm:grid-cols-[1fr_180px_auto]" onSubmit={addCustomItem}>
              <Input
                value={customName}
                onChange={(event) => setCustomName(event.target.value)}
                placeholder="单品名称"
              />
              <Input
                value={customColor}
                onChange={(event) => setCustomColor(event.target.value)}
                placeholder="颜色，可选"
              />
              <Button type="submit" disabled={!customName.trim()}>
                <Plus size={16} /> 添加
              </Button>
            </form>
          </Card>
        </section>
      </div>
    </main>
  );
}
