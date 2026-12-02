/**
 * 外部检索源的「商店」目录。
 *
 * 每条都是**实测过的真实接口**（不是示例占位）：config 里的 url / listPath / fieldMap
 * 直接对应目标站点的 JSON 结构。要加新条目，先在浏览器或 curl 里确认真实响应，
 * 别照着文档猜字段。
 *
 * 三种形态：
 *   - 内置代码插件（builtin）：实现在 src/server/external/*.ts，安装 = 启用
 *   - 需自建服务（selfHosted）：装完要给 baseUrl，卡片上提供部署命令
 *   - 纯配置式：点一下就写入 external_providers，立即能用
 */
export type CatalogCategory = "resource" | "game" | "book" | "code" | "news" | "media" | "web";

export type CatalogEntry = {
  id: string;
  name: string;
  category: CatalogCategory;
  description: string;
  builtin?: boolean;
  selfHosted?: { docs: string; command: string };
  config: Record<string, unknown>;
};

export const CATALOG: CatalogEntry[] = [
  {
    id: "searchgal",
    name: "SearchGal · Galgame",
    category: "resource",
    description: "聚合 26 个 galgame 资源站，返回直链与门槛标签（免登录 / 需代理 / 自建盘）。开箱可用。",
    builtin: true,
    config: { baseUrl: "https://netlify.api.searchgal.top", perSite: 8 },
  },
  {
    id: "pansou",
    name: "PanSou · 网盘资源",
    category: "resource",
    description: "TG 频道 + 40 余个插件的网盘聚合，覆盖百度 / 夸克 / 阿里 / 115 / 磁力 / ed2k 等 13 种类型。",
    builtin: true,
    selfHosted: {
      docs: "https://github.com/fish2018/pansou",
      command:
        "docker run -d --name pansou --restart unless-stopped -p 127.0.0.1:8890:8888 -e ENABLED_PLUGINS=hunhepan,jikepan,pansearch,panta,qupansou,thepiratebay,nyaa ghcr.io/fish2018/pansou:latest",
    },
    config: { baseUrl: "", perType: 6 },
  },
  {
    id: "searxng",
    name: "SearXNG · 网页搜索",
    category: "web",
    description: "自建元搜索，聚合 Google / Bing / Brave 等引擎。适合作为「搜不到资源时看看公开网页」的兜底。",
    builtin: true,
    selfHosted: {
      docs: "https://docs.searxng.org/",
      command:
        "docker run -d --name searxng -p 127.0.0.1:8880:8080 -v /opt/searxng:/etc/searxng docker.io/searxng/searxng:latest  # settings.yml 的 search.formats 必须含 json",
    },
    config: { baseUrl: "" },
  },
  {
    id: "archive-org",
    name: "Internet Archive",
    category: "resource",
    description: "互联网档案馆：图书、影音、软件、网页存档，千万级条目可直链下载。免 key。",
    config: {
      url: "https://archive.org/advancedsearch.php?q={{query}}&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=mediatype&rows=20&page=1&output=json",
      method: "GET",
      listPath: "response.docs",
      fieldMap: {
        title: "title",
        url: "https://archive.org/details/{identifier}",
        summary: "mediatype",
      },
      limit: 20,
    },
  },
  {
    id: "steam-search",
    name: "Steam 商店",
    category: "game",
    description: "Steam 商品搜索，带当前售价与封面。用来核对「这游戏到底多少钱」比翻商店快。",
    config: {
      url: "https://store.steampowered.com/api/storesearch/?term={{query}}&l=schinese&cc=CN",
      method: "GET",
      listPath: "items",
      fieldMap: {
        title: "name",
        url: "https://store.steampowered.com/app/{id}",
        imageUrl: "tiny_image",
        summary: "type",
      },
      limit: 20,
    },
  },
  {
    id: "hackernews",
    name: "Hacker News",
    category: "news",
    description: "HN 搜索（Algolia），查一个工具、一个库有没有人讨论过，常能翻出直接可用的资源。免 key。",
    config: {
      url: "https://hn.algolia.com/api/v1/search?query={{query}}&tags=story&hitsPerPage=20",
      method: "GET",
      listPath: "hits",
      fieldMap: {
        title: "title",
        url: "https://news.ycombinator.com/item?id={objectID}",
        summary: "author",
        publishedAt: "created_at",
      },
      limit: 20,
    },
  },
  {
    id: "stackexchange",
    name: "Stack Exchange",
    category: "code",
    description: "Stack Overflow 等站点的问答搜索，查报错、查用法。免 key（有配额）。",
    config: {
      url: "https://api.stackexchange.com/2.3/search?order=desc&sort=relevance&intitle={{query}}&site=stackoverflow",
      method: "GET",
      listPath: "items",
      fieldMap: { title: "title", url: "link", summary: "owner.display_name" },
      limit: 20,
    },
  },
  {
    id: "crossref",
    name: "Crossref 论文",
    category: "book",
    description: "跨出版社的 DOI 论文检索，返回正式出版版本链接。免 key。",
    config: {
      url: "https://api.crossref.org/works?query={{query}}&rows=20&select=title,URL,container-title,issued",
      method: "GET",
      listPath: "message.items",
      fieldMap: { title: "title", url: "URL", summary: "container-title" },
      limit: 20,
    },
  },
  {
    id: "huggingface",
    name: "Hugging Face 模型",
    category: "code",
    description: "模型 / 数据集搜索，看下载量和点赞数判断可不可用。免 key。",
    config: {
      url: "https://huggingface.co/api/models?search={{query}}&limit=20&sort=downloads&direction=-1",
      method: "GET",
      listPath: "",
      fieldMap: {
        title: "id",
        url: "https://huggingface.co/{id}",
        summary: "pipeline_tag",
      },
      limit: 20,
    },
  },
  {
    id: "wikipedia",
    name: "维基百科",
    category: "web",
    description: "中文维基全文搜索。查一个作品、一个人名、一个事件的准确说法。免 key。",
    config: {
      url: "https://zh.wikipedia.org/w/api.php?action=query&list=search&srsearch={{query}}&srlimit=20&format=json&utf8=1",
      method: "GET",
      listPath: "query.search",
      fieldMap: {
        title: "title",
        url: "https://zh.wikipedia.org/wiki/{title}",
        summary: "snippet",
      },
      limit: 20,
    },
  },
  {
    id: "itunes",
    name: "iTunes / App Store",
    category: "media",
    description: "Apple 的音乐、播客、App 搜索，带封面与作者。免 key。",
    config: {
      url: "https://itunes.apple.com/search?term={{query}}&limit=20&country=cn",
      method: "GET",
      listPath: "results",
      fieldMap: {
        title: "trackName",
        url: "trackViewUrl",
        imageUrl: "artworkUrl100",
        summary: "artistName",
      },
      limit: 20,
    },
  },
  {
    id: "npm",
    name: "npm 包",
    category: "code",
    description: "npm registry 搜索，查包名、版本、维护状态。免 key。",
    config: {
      url: "https://registry.npmjs.org/-/v1/search?text={{query}}&size=20",
      method: "GET",
      listPath: "objects",
      fieldMap: {
        title: "package.name",
        url: "package.links.npm",
        summary: "package.description",
      },
      limit: 20,
    },
  },
  {
    id: "github-repos",
    name: "GitHub 仓库",
    category: "code",
    description: "仓库搜索，按 star 排序。未认证限流 10 次/分钟，可作为找工具的补充。",
    config: {
      url: "https://api.github.com/search/repositories?q={{query}}&sort=stars&order=desc&per_page=20",
      method: "GET",
      headers: { accept: "application/vnd.github+json" },
      listPath: "items",
      fieldMap: {
        title: "full_name",
        url: "html_url",
        summary: "description",
        imageUrl: "owner.avatar_url",
        publishedAt: "pushed_at",
      },
      limit: 20,
    },
  },
];

export function findCatalogEntry(id: string): CatalogEntry | undefined {
  return CATALOG.find((e) => e.id === id);
}
