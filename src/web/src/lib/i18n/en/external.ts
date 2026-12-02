/** 外部检索抽屉（components/ExternalSearchPanel.tsx）。 */
export const EN_EXTERNAL: Record<string, string> = {
  "外部资源检索": "External search",
  "外部资源检索（第三方来源，未经验证）": "External search (third-party, unverified)",
  "关键词「{q}」· 结果来自第三方站点，未经验证，不进时间线也不会推送":
    "Query \"{q}\" · results come from third-party sites, unverified, never enter the timeline or get pushed",
  "已完成 {n}/{m} 个源": "{n}/{m} sources done",
  "{n} 条结果": "{n} results",
  "{n} 条库内已有": "{n} already in library",
  "{n} 条": "{n}",
  "不可用": "Unavailable",
  "无结果": "No results",
  "缓存": "cached",
  "提取码": "code",
  "库内已有": "already in library",
  "关闭": "Close",
  "外部检索失败": "External search failed",
  "外部检索连接中断：可能过于频繁，或外部源当前不可用":
    "External search connection dropped: possibly rate limited, or the external source is down",
  "外部源当前不可用": "This external source is currently unavailable",
  "正在连接外部源…": "Connecting to external sources…",
  "没有可用的外部源": "No external source enabled",
  "外部源都没有找到这个关键词": "No external source found this keyword",
  "免登录": "No login",
  "需登录": "Login required",
  "需付费": "Paid",
  "需回复": "Reply required",
  "自建盘": "Self-hosted drive",
  "不限速盘": "Unthrottled drive",
  "限速盘": "Throttled drive",
  "混合盘": "Mixed drives",
  "BT/磁力": "BT/magnet",
  "需代理": "Proxy required",
  /* 管理面板：外部检索源（components/ExternalProvidersPanel.tsx） */
  "外部检索源": "External sources",
  "只服务搜索框右侧的「外部检索」抽屉：结果不入库、不进时间线、不推送。":
    "Only powers the \"External search\" drawer next to the search box: results never enter the library, timeline, or push queue.",
  "新增源": "Add source",
  "id（唯一，小写字母/数字/-/_）": "id (unique, lowercase letters/digits/-/_)",
  "我的网盘搜索": "My drive search",
  "创建并继续编辑配置": "Create and edit config",
  "创建后会在列表里出现，点「编辑」填接口地址与字段映射。配置里的 header 会原样发给该域名，注意不要泄露无关 token。":
    "It appears in the list after creation; click Edit to fill the endpoint and field mapping. Headers in the config are sent verbatim to that domain — never put unrelated tokens there.",
  "还没有外部检索源": "No external source yet",
  "配置不是合法 JSON：{msg}": "Config is not valid JSON: {msg}",
  "请先填 id": "Fill in an id first",
  "删除外部源「{name}」？它的缓存也会一起清掉。": "Delete external source \"{name}\"? Its cache is cleared too.",
  "启用 {name}": "Enable {name}",
  "配置 JSON": "Config JSON",
  "内置插件支持 baseUrl / perSite / timeoutMs / fallbacks。改完立刻生效，缓存 6 小时过期。":
    "Built-in plugins accept baseUrl / perSite / timeoutMs / fallbacks. Changes apply immediately; cached results expire after 6 hours.",
  "配置式插件的字段：": "Config plugin fields:",
  "（用 {{query}} 占位，必填）· ": "(required, {{query}} placeholder) · ",
  "（结果数组的点路径，留空会自动找第一个对象数组）· ":
    "(dot path to the result array; empty means auto-detect the first object array) · ",
  "（title/url/summary/imageUrl/publishedAt/extractCode/size/tags 的字段名）":
    "(field names for title/url/summary/imageUrl/publishedAt/extractCode/size/tags)",
  "只吃 JSON 响应；需要 SSE、POST 表单或解析 HTML 的源得写成代码插件（src/server/external/）。":
    "JSON responses only. Sources needing SSE, POST forms, or HTML parsing must be code plugins under src/server/external/.",
  "config 必须是 JSON 对象": "config must be a JSON object",
  /* 独立搜索页（components/SearchPage.tsx） */
  "外部检索": "External search",
  "跨第三方站点直接找资源。结果未经验证，不进时间线、不进推送，也不参与打分。":
    "Search third-party sites directly. Results are unverified and never enter the timeline, push queue, or scoring.",
  "搜 galgame、网盘资源、网页线索…": "Search galgame, cloud drive files, web leads…",
  "最近搜索": "Recent searches",
  "输入关键词，并发查询上面这些来源。": "Type a keyword to query these sources concurrently.",
  "还没有启用任何外部源 —— 到「管理区 → 数据源运维 → 外部检索源」里启用一个。":
    "No external source is enabled yet — turn one on under Admin → Source ops → External sources.",
  "这些源都没有找到这个关键词": "None of these sources found that keyword",
  "外部检索没有可用来源": "No source available for external search",
  "{n} 条结果已在库内，标绿置顶": "{n} results already in the library, pinned in green",
  /* 源分享：导入 / 导出 */
  "导入": "Import",
  "导出全部": "Export all",
  "已复制": "Copied",
  "复制": "Copy",
  "粘贴 JSON 或填一个地址": "Paste JSON or fill in a URL",
  "粘贴源定义 JSON（单源，或 {sources:[...]} 索引）": "Paste a source definition (single source, or a {sources:[...]} index)",
  "或者填一个索引地址（https://…/sources.json），二选一": "Or point at an index URL (https://…/sources.json) — one of the two",
  "内置插件（searchgal / pansou / searxng）不能通过导入覆盖，它们的实现在代码里。导出的 JSON 会自动清空 token 与鉴权 header。":
    "Built-in sources (searchgal / pansou / searxng) cannot be overridden by import — their implementation lives in code. Exported JSON has tokens and auth headers stripped.",
  "复制该源的分享 JSON（不含凭据）": "Copy this source as shareable JSON (no credentials)",
  "已导入 {n} 个源": "Imported {n} source(s)",
  "导入 {n} 个，跳过 {m} 个：{list}": "Imported {n}, skipped {m}: {list}",
  "展开其余 {n} 条": "Show the other {n}",
  "重新查询": "Search again",
};
