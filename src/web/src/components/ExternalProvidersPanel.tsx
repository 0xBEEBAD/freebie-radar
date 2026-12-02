import { useEffect, useState } from "react";
import { Copy, Download, Pencil, Plug, Plus, Save, Store, Trash2, X } from "lucide-react";
import { ExternalStore } from "./ExternalStore.tsx";
import { t } from "../lib/i18n.ts";

type Row = { id: string; label: string; builtin: boolean; enabled: boolean; config: Record<string, unknown> };

/** 新增源的默认模板：URL 模板 + 结果数组路径 + 字段映射，覆盖大多数 JSON 搜索接口。 */
const NEW_TEMPLATE = {
  url: "https://example.com/api/search?q={{query}}",
  method: "GET",
  listPath: "data.list",
  fieldMap: { title: "name", url: "link", extractCode: "pwd" },
};

/**
 * 外部检索源管理。
 *
 * 这里只管「外部检索」抽屉用到的第三方源 —— 它们和 collectors（时间线数据源）是两套东西：
 * 外部结果永不落 items，所以这一页没有分类/间隔/游标这些字段，只有地址与字段映射。
 */
export function ExternalProvidersPanel() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editJson, setEditJson] = useState("");

  const [adding, setAdding] = useState(false);
  const [view, setView] = useState<"store" | "installed">("store");
  const [sharing, setSharing] = useState(false);
  const [shareText, setShareText] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [shareResult, setShareResult] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [newId, setNewId] = useState("");
  const [newLabel, setNewLabel] = useState("");

  async function load() {
    try {
      const r = await fetch("/api/external/providers/config", { cache: "no-cache" });
      const body = (await r.json().catch(() => ({}))) as { providers?: Row[]; error?: string };
      if (!r.ok) throw new Error(body.error ?? `${r.status}`);
      setRows(body.providers ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function put(id: string, payload: { label?: string; enabled?: boolean; config?: Record<string, unknown> }) {
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/external/providers/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) throw new Error(body.error ?? `${r.status}`);
      await load();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function toggle(row: Row) {
    await put(row.id, { enabled: !row.enabled });
  }

  function startEdit(row: Row) {
    setEditing(row.id);
    setEditLabel(row.label);
    setEditJson(JSON.stringify(row.config, null, 2));
    setError(null);
    setAdding(false);
  }

  async function saveEdit(row: Row) {
    let config: Record<string, unknown>;
    try {
      const parsed = JSON.parse(editJson);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(t("config 必须是 JSON 对象"));
      config = parsed as Record<string, unknown>;
    } catch (err) {
      setError(t("配置不是合法 JSON：{msg}", { msg: err instanceof Error ? err.message : String(err) }));
      return;
    }
    if (await put(row.id, { label: editLabel, enabled: row.enabled, config })) setEditing(null);
  }

  async function create() {
    const id = newId.trim().toLowerCase();
    if (!id) {
      setError(t("请先填 id"));
      return;
    }
    if (await put(id, { label: newLabel.trim() || id, enabled: true, config: NEW_TEMPLATE })) {
      setNewId("");
      setNewLabel("");
      setAdding(false);
    }
  }

  async function doImport() {
    if (!shareText.trim() && !shareUrl.trim()) {
      setShareResult(t("粘贴 JSON 或填一个地址"));
      return;
    }
    setBusy(true);
    setShareResult(null);
    try {
      const r = await fetch("/api/external/providers/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: shareText.trim(), url: shareUrl.trim() }),
      });
      const body = (await r.json().catch(() => ({}))) as { imported?: number; skipped?: { id: string; reason: string }[]; error?: string };
      if (!r.ok) throw new Error(body.error ?? `${r.status}`);
      await load();
      const skipped = body.skipped ?? [];
      setShareResult(
        skipped.length
          ? t("导入 {n} 个，跳过 {m} 个：{list}", { n: body.imported ?? 0, m: skipped.length, list: skipped.map((s) => `${s.id}（${s.reason}）`).join("、") })
          : t("已导入 {n} 个源", { n: body.imported ?? 0 }),
      );
      setShareText("");
      setShareUrl("");
    } catch (err) {
      setShareResult(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function copyOne(row: Row) {
    try {
      const r = await fetch(`/api/external/providers/${encodeURIComponent(row.id)}/export`);
      const body = (await r.json()) as Record<string, unknown>;
      if (!r.ok) throw new Error(String(body.error ?? r.status));
      await navigator.clipboard.writeText(JSON.stringify(body, null, 2));
      setCopied(row.id);
      setTimeout(() => setCopied(null), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function copyAll() {
    try {
      const r = await fetch("/api/external/providers/export");
      const body = await r.json();
      await navigator.clipboard.writeText(JSON.stringify(body, null, 2));
      setCopied("__all__");
      setTimeout(() => setCopied(null), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function remove(row: Row) {
    if (!window.confirm(t("删除外部源「{name}」？它的缓存也会一起清掉。", { name: row.label }))) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/external/providers/${encodeURIComponent(row.id)}`, { method: "DELETE" });
      const body = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) throw new Error(body.error ?? `${r.status}`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1 rounded-lg border border-ink-200 bg-canvas p-0.5 text-[12px]">
        <button
          type="button"
          onClick={() => setView("store")}
          className={
            "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors " +
            (view === "store" ? "bg-surface text-accent shadow-sm" : "text-ink-600 hover:text-ink-950")
          }
        >
          <Store size={13} />
          {t("插件商店")}
        </button>
        <button
          type="button"
          onClick={() => setView("installed")}
          className={
            "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors " +
            (view === "installed" ? "bg-surface text-accent shadow-sm" : "text-ink-600 hover:text-ink-950")
          }
        >
          <Plug size={13} />
          {t("已安装 ({n})", { n: rows?.length ?? 0 })}
        </button>
      </div>

      {view === "store" ? (
        <div className="panel p-4">
          <ExternalStore onInstalled={() => void load()} />
        </div>
      ) : (
      <>
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 px-4 py-3">
          <div>
            <h3 className="text-[14px] font-semibold text-ink-950">{t("外部检索源")}</h3>
            <p className="mt-0.5 text-[11px] leading-4 text-ink-400">
              {t("只服务搜索框右侧的「外部检索」抽屉：结果不入库、不进时间线、不推送。")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setAdding((v) => !v);
                setSharing(false);
                setEditing(null);
                setError(null);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-ink-200 bg-surface px-2.5 py-1.5 text-[12px] font-medium text-ink-700 transition-colors hover:border-accent hover:text-accent"
            >
              <Plus size={13} />
              {t("新增源")}
            </button>
            <button
              type="button"
              onClick={() => {
                setSharing((v) => !v);
                setAdding(false);
                setEditing(null);
                setShareResult(null);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-ink-200 bg-surface px-2.5 py-1.5 text-[12px] font-medium text-ink-700 transition-colors hover:border-accent hover:text-accent"
            >
              <Download size={13} />
              {t("导入")}
            </button>
            <button
              type="button"
              onClick={() => void copyAll()}
              className="inline-flex items-center gap-1 rounded-md border border-ink-200 bg-surface px-2.5 py-1.5 text-[12px] font-medium text-ink-700 transition-colors hover:border-accent hover:text-accent"
            >
              <Copy size={13} />
              {copied === "__all__" ? t("已复制") : t("导出全部")}
            </button>
          </div>
        </div>

        {sharing ? (
          <div className="space-y-2 border-b border-ink-100 bg-canvas px-4 py-3">
            <label className="flex flex-col gap-1 text-[11px] text-ink-500">
              {t("粘贴源定义 JSON（单源，或 {sources:[...]} 索引）")}
              <textarea
                value={shareText}
                onChange={(e) => setShareText(e.target.value)}
                spellCheck={false}
                rows={5}
                placeholder={'{\n  "id": "my-pan-search",\n  "label": "我的网盘搜索",\n  "url": "https://example.com/api?q={{query}}",\n  "listPath": "data.list",\n  "fieldMap": { "title": "name", "url": "link" }\n}'}
                className="w-full resize-y rounded-md border border-ink-200 bg-surface px-2 py-1.5 font-mono text-[11px] leading-5 text-ink-950 outline-none focus:border-accent"
              />
            </label>
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-[11px] text-ink-500">
                {t("或者填一个索引地址（https://…/sources.json），二选一")}
                <input
                  value={shareUrl}
                  onChange={(e) => setShareUrl(e.target.value)}
                  placeholder="https://raw.githubusercontent.com/<你>/<仓库>/main/sources.json"
                  className="h-7 w-full rounded-md border border-ink-200 bg-surface px-2 font-mono text-[11px] text-ink-950 outline-none focus:border-accent"
                />
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() => void doImport()}
                className="inline-flex items-center gap-1 rounded-md border border-accent bg-accent/10 px-2.5 py-1.5 text-[12px] font-medium text-accent disabled:opacity-50"
              >
                <Download size={13} />
                {t("导入")}
              </button>
            </div>
            {shareResult ? <p className="text-[11px] text-ink-600">{shareResult}</p> : null}
            <p className="text-[11px] text-ink-400">
              {t("内置插件（searchgal / pansou / searxng）不能通过导入覆盖，它们的实现在代码里。导出的 JSON 会自动清空 token 与鉴权 header。")}
            </p>
          </div>
        ) : null}

        {adding ? (
          <div className="space-y-2 border-b border-ink-100 bg-canvas px-4 py-3">
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1 text-[11px] text-ink-500">
                {t("id（唯一，小写字母/数字/-/_）")}
                <input
                  value={newId}
                  onChange={(e) => setNewId(e.target.value)}
                  placeholder="my-pan-search"
                  className="h-7 w-48 rounded-md border border-ink-200 bg-surface px-2 text-[12px] text-ink-950 outline-none focus:border-accent"
                />
              </label>
              <label className="flex flex-col gap-1 text-[11px] text-ink-500">
                {t("显示名称")}
                <input
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder={t("我的网盘搜索")}
                  className="h-7 w-48 rounded-md border border-ink-200 bg-surface px-2 text-[12px] text-ink-950 outline-none focus:border-accent"
                />
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() => void create()}
                className="inline-flex items-center gap-1 rounded-md border border-accent bg-accent/10 px-2.5 py-1.5 text-[12px] font-medium text-accent disabled:opacity-50"
              >
                <Save size={13} />
                {t("创建并继续编辑配置")}
              </button>
            </div>
            <p className="text-[11px] text-ink-400">
              {t("创建后会在列表里出现，点「编辑」填接口地址与字段映射。配置里的 header 会原样发给该域名，注意不要泄露无关 token。")}
            </p>
          </div>
        ) : null}

        {error ? (
          <div className="border-b border-ink-100 bg-red-50 px-4 py-2 text-[11px] text-red-700">{error}</div>
        ) : null}

        {rows === null ? (
          <p className="px-4 py-6 text-center text-[11px] text-ink-400">{t("加载中…")}</p>
        ) : rows.length === 0 ? (
          <p className="px-4 py-6 text-center text-[11px] text-ink-400">{t("还没有外部检索源")}</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {rows.map((row) => (
              <li key={row.id} className="px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="checkbox"
                    checked={row.enabled}
                    disabled={busy}
                    onChange={() => void toggle(row)}
                    aria-label={t("启用 {name}", { name: row.label })}
                    className="size-3.5 accent-[var(--color-accent)]"
                  />
                  <span className={"text-[12px] font-medium " + (row.enabled ? "text-ink-950" : "text-ink-400")}>
                    {row.label}
                  </span>
                  <code className="rounded bg-ink-100 px-1 py-px font-mono text-[11px] text-ink-500">{row.id}</code>
                  {row.builtin ? (
                    <span className="rounded bg-ink-100 px-1 py-px text-[10px] text-ink-500">{t("内置")}</span>
                  ) : (
                    <span className="rounded bg-accent/10 px-1 py-px text-[10px] text-accent">{t("自定义")}</span>
                  )}
                  <span className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(row)}
                      className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] text-ink-500 hover:bg-ink-100 hover:text-ink-700"
                    >
                      <Pencil size={12} />
                      {t("编辑")}
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyOne(row)}
                      className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] text-ink-500 hover:bg-ink-100 hover:text-ink-700"
                      title={t("复制该源的分享 JSON（不含凭据）")}
                    >
                      <Copy size={12} />
                      {copied === row.id ? t("已复制") : t("复制")}
                    </button>
                    {row.builtin ? null : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void remove(row)}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] text-ink-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        <Trash2 size={12} />
                        {t("删除")}
                      </button>
                    )}
                  </span>
                </div>

                {editing === row.id ? (
                  <div className="mt-2 space-y-2 rounded-md border border-ink-200 bg-canvas p-2.5">
                    <label className="flex flex-col gap-1 text-[11px] text-ink-500">
                      {t("显示名称")}
                      <input
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        className="h-7 w-64 rounded-md border border-ink-200 bg-surface px-2 text-[12px] text-ink-950 outline-none focus:border-accent"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] text-ink-500">
                      {t("配置 JSON")}
                      <textarea
                        value={editJson}
                        onChange={(e) => setEditJson(e.target.value)}
                        spellCheck={false}
                        rows={row.builtin ? 5 : 9}
                        className="w-full resize-y rounded-md border border-ink-200 bg-surface px-2 py-1.5 font-mono text-[11px] leading-5 text-ink-950 outline-none focus:border-accent"
                      />
                      {row.builtin ? (
                        <span className="text-[10px] text-ink-400">
                          {t("内置插件支持 baseUrl / perSite / timeoutMs / fallbacks。改完立刻生效，缓存 6 小时过期。")}
                        </span>
                      ) : null}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void saveEdit(row)}
                        className="inline-flex items-center gap-1 rounded-md border border-accent bg-accent/10 px-2.5 py-1 text-[11px] font-medium text-accent disabled:opacity-50"
                      >
                        <Save size={12} />
                        {t("保存")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(null);
                          setError(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-ink-500 hover:bg-ink-100"
                      >
                        <X size={12} />
                        {t("取消")}
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="panel space-y-1.5 p-4 text-[11px] leading-5 text-ink-500">
        <p>
          {t("配置式插件的字段：")}
          <code className="rounded bg-ink-100 px-1 font-mono">url</code> {t("（用 {{query}} 占位，必填）· ")}
          <code className="rounded bg-ink-100 px-1 font-mono">method</code> ·{" "}
          <code className="rounded bg-ink-100 px-1 font-mono">headers</code> ·{" "}
          <code className="rounded bg-ink-100 px-1 font-mono">body</code> ·{" "}
          <code className="rounded bg-ink-100 px-1 font-mono">listPath</code>{" "}
          {t("（结果数组的点路径，留空会自动找第一个对象数组）· ")}
          <code className="rounded bg-ink-100 px-1 font-mono">fieldMap</code>{" "}
          {t("（title/url/summary/imageUrl/publishedAt/extractCode/size/tags 的字段名）")}
        </p>
        <p className="text-ink-400">
          {t("只吃 JSON 响应；需要 SSE、POST 表单或解析 HTML 的源得写成代码插件（src/server/external/）。")}
        </p>
      </div>
      </>
      )}
    </div>
  );
}
