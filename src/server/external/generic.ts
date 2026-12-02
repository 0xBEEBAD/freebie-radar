import { pickStr, safeUrl, type ExternalHit, type ExternalProvider } from "./types.ts";

/**
 * 配置式插件：只吃普通 JSON API，不执行任何用户提供的代码。
 *
 * config 形如：
 * {
 *   "url": "https://example.com/api/search?q={{query}}",
 *   "method": "GET",
 *   "headers": { "authorization": "Bearer XXX" },
 *   "listPath": "data.list",
 *   "fieldMap": { "title": "name", "url": "link", "extractCode": "pwd" }
 * }
 *
 * 不给 listPath 时自动找响应里第一个「对象数组」，覆盖大多数搜索接口。
 * headers 里填的 token 会原样发给配置的域名，管理面板必须提示这一点。
 */
type GenericSpec = {
  url?: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  listPath?: string;
  fieldMap?: Record<string, string>;
  limit?: number;
};

const MAX_LIMIT = 50;

function dig(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const seg of path.split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[seg];
  }
  return cur;
}

/** 兜底：广度优先找第一层「至少含一个对象的数组」 */
function firstArray(obj: unknown, depth = 0): unknown[] | null {
  if (depth > 4 || obj === null || typeof obj !== "object") return null;
  if (Array.isArray(obj)) return obj.some((x) => x && typeof x === "object" && !Array.isArray(x)) ? obj : null;
  for (const v of Object.values(obj as Record<string, unknown>)) {
    const hit = firstArray(v, depth + 1);
    if (hit) return hit;
  }
  return null;
}

function fill(template: string, query: string): string {
  return template.replace(/\{\{query\}\}/g, encodeURIComponent(query));
}

export function createGenericProvider(row: {
  id: string;
  label: string;
  timeoutMs: number;
  config: Record<string, unknown>;
}): ExternalProvider {
  return {
    id: row.id,
    label: row.label,
    async search(ctx) {
      const spec = row.config as GenericSpec;
      const urlTemplate = pickStr(spec.url, 2048);
      if (!urlTemplate) throw new Error("未配置请求地址");
      const url = fill(urlTemplate, ctx.query);
      const outer = safeUrl(url);
      if (!outer) throw new Error("请求地址必须是 http(s)");

      const method = (pickStr(spec.method, 8) || "GET").toUpperCase();
      const headers: Record<string, string> = {};
      for (const [k, v] of Object.entries(spec.headers ?? {})) {
        const name = pickStr(k, 64).toLowerCase();
        if (!name || name === "host" || name === "content-length") continue;
        headers[name] = pickStr(v, 2048);
      }
      const body = method === "GET" ? undefined : fill(pickStr(spec.body, 4096) || `q=${encodeURIComponent(ctx.query)}`, ctx.query);
      if (body && !headers["content-type"]) headers["content-type"] = "application/x-www-form-urlencoded";

      const res = await ctx.http.raw(outer, { method, headers, body, timeoutMs: ctx.timeoutMs });
      if (res.status >= 400) throw new Error(`HTTP ${res.status}`);
      let data: unknown;
      try {
        data = JSON.parse(res.body);
      } catch {
        throw new Error("响应不是 JSON（HTML 页面需要写代码插件）");
      }

      const listPath = pickStr(spec.listPath, 200);
      const list = listPath ? dig(data, listPath) : firstArray(data);
      if (!Array.isArray(list)) throw new Error(listPath ? `listPath "${listPath}" 不是数组` : "没在响应里找到结果数组");

      const map = spec.fieldMap ?? {};
      const perLimit = Math.min(Math.max(Number(spec.limit ?? ctx.limit) || ctx.limit, 1), MAX_LIMIT);
      const out: ExternalHit[] = [];
      const seen = new Set<string>();
      for (const raw of list) {
        if (out.length >= Math.min(perLimit, ctx.limit)) break;
        if (!raw || typeof raw !== "object") continue;
        const item = raw as Record<string, unknown>;
        const title = pickStr(dig(item, pickStr(map.title, 120) || "title"), 200);
        const itemUrl = safeUrl(dig(item, pickStr(map.url, 120) || "url"));
        if (!title || !itemUrl || seen.has(itemUrl)) continue;
        seen.add(itemUrl);
        const take = (field: string) => pickStr(dig(item, pickStr(map[field], 120)), 400);
        const tags = dig(item, pickStr(map.tags, 120));
        out.push({
          title,
          url: itemUrl,
          summary: take("summary") || null,
          imageUrl: safeUrl(dig(item, pickStr(map.imageUrl, 120))) || null,
          publishedAt: take("publishedAt") || null,
          extractCode: take("extractCode") || null,
          size: take("size") || null,
          tags: Array.isArray(tags) ? tags.map((t) => pickStr(t, 24)).filter(Boolean).slice(0, 6) : undefined,
          provider: row.id,
          providerLabel: row.label,
        });
      }
      return out;
    },
  };
}

export type { GenericSpec };
