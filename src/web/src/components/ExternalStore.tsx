import { useEffect, useState } from "react";
import { Check, Copy, Download, Loader2, Plug, RefreshCw, Terminal } from "lucide-react";
import { t } from "../lib/i18n.ts";

type CatalogEntry = {
  id: string;
  name: string;
  category: string;
  description: string;
  builtin?: boolean;
  selfHosted?: { docs: string; command: string };
  installed: boolean;
  enabled: boolean;
  needsSetup: boolean;
};

const CATEGORY_LABEL: Record<string, string> = {
  resource: "资源",
  game: "游戏",
  book: "图书论文",
  code: "代码模型",
  news: "资讯",
  media: "影音",
  web: "网页",
};

/**
 * 插件商店。卡片来自服务端目录（src/server/external/catalog.ts），
 * 安装即写入 external_providers —— 纯配置式的装完立刻能用，
 * 需自建服务的（PanSou / SearXNG）装完给出部署命令并保持停用，填了地址再开。
 */
export function ExternalStore({ onInstalled }: { onInstalled: () => void }) {
  const [entries, setEntries] = useState<CatalogEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<string>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [note, setNote] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState<string | null>(null);

  async function load() {
    try {
      const r = await fetch("/api/external/catalog", { cache: "no-cache" });
      const body = (await r.json().catch(() => ({}))) as { entries?: CatalogEntry[]; error?: string };
      if (!r.ok) throw new Error(body.error ?? `${r.status}`);
      setEntries(body.entries ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function install(entry: CatalogEntry) {
    setBusy(entry.id);
    try {
      const r = await fetch(`/api/external/catalog/${encodeURIComponent(entry.id)}/install`, { method: "POST" });
      const body = (await r.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!r.ok) throw new Error(body.error ?? `${r.status}`);
      setNote((prev) => ({ ...prev, [entry.id]: body.message ?? t("已安装") }));
      await load();
      onInstalled();
    } catch (err) {
      setNote((prev) => ({ ...prev, [entry.id]: err instanceof Error ? err.message : String(err) }));
    } finally {
      setBusy(null);
    }
  }

  async function test(entry: CatalogEntry) {
    setTesting(entry.id);
    try {
      const r = await fetch(`/api/external/providers/${encodeURIComponent(entry.id)}/test`, { method: "POST" });
      const body = (await r.json().catch(() => ({}))) as { ok?: boolean; hits?: number; elapsedMs?: number; error?: string };
      if (!r.ok) throw new Error(body.error ?? `${r.status}`);
      setNote((prev) => ({
        ...prev,
        [entry.id]: body.ok
          ? t("连通正常 · {n} 条 · {ms}ms", { n: body.hits ?? 0, ms: body.elapsedMs ?? 0 })
          : t("失败：{msg}", { msg: body.error ?? "?" }),
      }));
    } catch (err) {
      setNote((prev) => ({ ...prev, [entry.id]: err instanceof Error ? err.message : String(err) }));
    } finally {
      setTesting(null);
    }
  }

  async function copyCommand(entry: CatalogEntry) {
    if (!entry.selfHosted) return;
    try {
      await navigator.clipboard.writeText(entry.selfHosted.command);
      setCopied(entry.id);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* 忽略 */
    }
  }

  const categories = ["all", ...new Set((entries ?? []).map((e) => e.category))];
  const shown = (entries ?? []).filter((e) => category === "all" || e.category === category);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={
              "rounded-full border px-2 py-0.5 transition-colors " +
              (category === c ? "border-accent bg-accent/10 text-accent" : "border-ink-200 text-ink-500 hover:border-accent")
            }
          >
            {c === "all" ? t("全部") : t(CATEGORY_LABEL[c] ?? c)}
          </button>
        ))}
        <button
          type="button"
          onClick={() => void load()}
          className="ml-auto inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-ink-500 hover:text-accent"
        >
          <RefreshCw size={11} />
          {t("刷新")}
        </button>
      </div>

      {error ? <p className="text-[11px] text-red-600">{error}</p> : null}

      {entries === null ? (
        <p className="py-6 text-center text-[11px] text-ink-400">{t("加载中…")}</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((entry) => {
            const noteText = note[entry.id];
            return (
              <div key={entry.id} className="flex flex-col rounded-md border border-ink-200 bg-surface p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[12px] font-medium text-ink-950">{entry.name}</span>
                      {entry.installed ? (
                        <Check size={12} className={entry.enabled ? "shrink-0 text-emerald-600" : "shrink-0 text-ink-300"} />
                      ) : null}
                    </div>
                    <span className="mt-0.5 inline-block rounded bg-ink-100 px-1 py-px text-[10px] text-ink-500">
                      {t(CATEGORY_LABEL[entry.category] ?? entry.category)}
                    </span>
                  </div>
                  {entry.installed ? (
                    <span className="shrink-0 text-[10px] text-ink-400">{entry.enabled ? t("已启用") : t("已停用")}</span>
                  ) : null}
                </div>

                <p className="mt-1.5 flex-1 text-[11px] leading-[1.6] text-ink-500">{entry.description}</p>

                {entry.selfHosted ? (
                  <div className="mt-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => void copyCommand(entry)}
                      className="inline-flex w-full items-center gap-1 rounded border border-ink-200 bg-canvas px-1.5 py-1 text-left font-mono text-[10px] text-ink-500 hover:border-accent hover:text-accent"
                      title={entry.selfHosted.command}
                    >
                      <Terminal size={10} className="shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{copied === entry.id ? t("已复制部署命令") : entry.selfHosted.command}</span>
                      <Copy size={10} className="shrink-0" />
                    </button>
                    <a
                      href={entry.selfHosted.docs}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-ink-400 underline-offset-2 hover:text-accent hover:underline"
                    >
                      {t("部署文档")}
                    </a>
                  </div>
                ) : null}

                <div className="mt-2 flex items-center gap-1.5">
                  {entry.installed ? (
                    <>
                      <span className="text-[11px] text-ink-400">
                        {entry.needsSetup ? t("待填实例地址") : t("已安装")}
                      </span>
                      {entry.needsSetup ? null : (
                        <button
                          type="button"
                          disabled={testing === entry.id}
                          onClick={() => void test(entry)}
                          className="ml-auto inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-ink-500 hover:text-accent disabled:opacity-50"
                        >
                          {testing === entry.id ? <Loader2 size={11} className="animate-spin" /> : <Plug size={11} />}
                          {t("检测")}
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busy === entry.id}
                      onClick={() => void install(entry)}
                      className="inline-flex items-center gap-1 rounded-md border border-accent bg-accent/10 px-2 py-1 text-[11px] font-medium text-accent transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {busy === entry.id ? <Loader2 size={11} className="animate-spin" /> : <Download size={11} />}
                      {t("安装")}
                    </button>
                  )}
                </div>

                {noteText ? <p className="mt-1 text-[10px] leading-4 text-ink-500">{noteText}</p> : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
