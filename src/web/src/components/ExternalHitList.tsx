import { useState } from "react";
import { CheckCheck, ChevronDown, ExternalLink } from "lucide-react";
import { t } from "../lib/i18n.ts";
import type { ExternalHit, ExternalStatus } from "../lib/useExternalSearch.ts";

/** 上游自己标的门槛，直译过来但不背书 —— 卡片上照原样展示。 */
export const TAG_TEXT: Record<string, string> = {
  NoReq: "免登录",
  Login: "需登录",
  LoginPay: "需付费",
  LoginRep: "需回复",
  SuDrive: "自建盘",
  NoSplDrive: "不限速盘",
  SplDrive: "限速盘",
  MixDrive: "混合盘",
  BTmag: "BT/磁力",
  magic: "需代理",
};

export function ExternalHitRow({ hit }: { hit: ExternalHit }) {
  const verified = Boolean(hit.existingItemId);
  // 站点与门槛标签用 · 连成一行纯文本：每条都画 chip 时，30 条结果的视觉噪音压过内容本身
  const meta = [hit.summary, ...(hit.tags ?? []).map((tag) => TAG_TEXT[tag] ?? tag), hit.size].filter(Boolean) as string[];
  if (verified) meta.push(t("库内已有"));
  return (
    <a
      href={hit.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className={"group flex flex-col gap-px px-2.5 py-1.5 transition-colors " + (verified ? "bg-emerald-50/70 hover:bg-emerald-50" : "hover:bg-canvas")}
    >
      <div className="flex items-center gap-1.5">
        {verified ? <CheckCheck size={11} className="shrink-0 text-emerald-700" /> : null}
        <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-ink-900 group-hover:text-accent">{hit.title}</span>
        {hit.extractCode ? (
          <span className="shrink-0 rounded bg-accent/10 px-1 font-mono text-[11px] text-accent">{hit.extractCode}</span>
        ) : null}
        <ExternalLink size={11} className="shrink-0 text-ink-300 group-hover:text-accent" />
      </div>
      {meta.length ? <div className="truncate text-[11px] text-ink-400">{meta.join(" · ")}</div> : null}
    </a>
  );
}

/** 一个源的整块结果（标题行 + 列表 / 失败提示）。抽屉和独立搜索页共用。 */
export function ExternalProviderBlock({
  status,
  showCount = true,
  collapsedSize,
}: {
  status: ExternalStatus;
  showCount?: boolean;
  /** 给了就先只显示这么多条，剩下的折叠 —— 搜索页三个源并排时，不让最快返回的那个把别的挤到屏幕外 */
  collapsedSize?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const hits = [...status.hits].sort((a, b) => Number(Boolean(b.existingItemId)) - Number(Boolean(a.existingItemId)));
  const visible = collapsedSize && !expanded ? hits.slice(0, collapsedSize) : hits;
  const hidden = hits.length - visible.length;
  return (
    <section>
      <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="font-medium text-ink-700">{status.label}</span>
        {showCount ? (
          <span className="text-ink-400">
            {!status.ok ? t("不可用") : status.hits.length ? t("{n} 条", { n: status.hits.length }) : t("无结果")}
          </span>
        ) : null}
        {status.cached ? <span className="text-ink-400">{t("缓存")}</span> : null}
        {typeof status.elapsedMs === "number" ? <span className="ml-auto text-ink-400">{status.elapsedMs}ms</span> : null}
      </div>
      {status.ok ? (
        visible.length ? (
          <>
            <div className="divide-y divide-ink-100 overflow-hidden rounded-md border border-ink-200 bg-surface">
              {visible.map((hit) => (
                <ExternalHitRow key={`${hit.provider}:${hit.url}`} hit={hit} />
              ))}
            </div>
            {hidden > 0 ? (
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-ink-500 transition-colors hover:text-accent"
              >
                <ChevronDown size={12} />
                {t("展开其余 {n} 条", { n: hidden })}
              </button>
            ) : null}
          </>
        ) : null
      ) : (
        <p className="rounded-md border border-dashed border-ink-200 px-2.5 py-1.5 text-[11px] text-ink-400">
          {status.error ?? t("外部源当前不可用")}
        </p>
      )}
    </section>
  );
}
