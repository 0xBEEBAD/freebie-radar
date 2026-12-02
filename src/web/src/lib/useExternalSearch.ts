import { useEffect, useRef, useState } from "react";

/* 错误统一用空串表示「连接断了、拿不到原因」，由 UI 翻成当地语言，别在这里写死文案 */

export type ExternalHit = {
  title: string;
  url: string;
  summary?: string | null;
  imageUrl?: string | null;
  publishedAt?: string | null;
  tags?: string[];
  extractCode?: string | null;
  size?: string | null;
  provider: string;
  providerLabel: string;
  existingItemId?: number | null;
};

export type ExternalStatus = {
  provider: string;
  label: string;
  ok: boolean;
  hits: ExternalHit[];
  error?: string;
  cached?: boolean;
  elapsedMs?: number;
};

export type ExternalDone = { providers: number; hits: number; existing: number };

/**
 * 外部检索的 SSE 订阅。
 * 抽屉和独立搜索页共用这一个 hook —— 两边看到的帧语义必须一致，
 * 各写一份迟早会在「谁先关连接」「怎么算完成」上分叉。
 */
export function useExternalSearch(
  query: string,
  opts: { providers?: string[]; skipCache?: boolean } = {},
): { statuses: ExternalStatus[]; done: ExternalDone | null; error: string | null; running: boolean } {
  const [statuses, setStatuses] = useState<ExternalStatus[]>([]);
  const [done, setDone] = useState<ExternalDone | null>(null);
  const [error, setError] = useState<string | null>(null);
  const providerKey = (opts.providers ?? []).join(",");
  const skipCache = opts.skipCache === true;
  const startedAt = useRef(0);

  useEffect(() => {
    setStatuses([]);
    setDone(null);
    setError(null);
    const q = query.trim();
    if (!q) return;
    startedAt.current = Date.now();
    const params = new URLSearchParams({ q });
    if (providerKey) params.set("providers", providerKey);
    if (skipCache) params.set("refresh", "1");

    const es = new EventSource(`/api/external/search?${params.toString()}`);
    es.onmessage = (event) => {
      let ev: { type?: string; value?: ExternalStatus; error?: string } & Partial<ExternalDone>;
      try {
        ev = JSON.parse(event.data);
      } catch {
        return;
      }
      if (ev.type === "provider" && ev.value) {
        const value = ev.value;
        setStatuses((prev) => [...prev.filter((s) => s.provider !== value.provider), value]);
      } else if (ev.type === "done") {
        setDone({ providers: ev.providers ?? 0, hits: ev.hits ?? 0, existing: ev.existing ?? 0 });
        es.close();
      } else if (ev.type === "error") {
        setError(ev.error ?? "");
        es.close();
      }
    };
    es.onerror = () => {
      // 服务端主动关闭后 EventSource 也会回调 onerror，done 已置位时不再当成失败
      setError((prev) => prev ?? "");
      es.close();
    };
    return () => es.close();
  }, [query, providerKey, skipCache]);

  const finished = done !== null || error !== null;
  return { statuses, done, error, running: Boolean(query.trim()) && !finished };
}
