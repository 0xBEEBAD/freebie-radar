# 登录态站点采集（知乎 / 小红书 / 小黑盒）

这三个站点依赖浏览器登录态与前端签名，无法用纯 HTTP 抓取，走 `scripts/pw-collect.mjs`：
用持久化的 Chrome Profile 跑，抓公开帖后回传给雷达。

## 方式一：本机回环登录服务（推荐）

```bash
node scripts/pw-collect.mjs serve
```

然后在网页「数据源运维」点「扫码登录」打开登录窗口，扫码完成后自动抓取并回传。
不需要本地装 Node / Playwright 的话，页面也提供一段 **Tampermonkey 油猴脚本**，复制即用。

## 方式二：服务器定时脚本

适合有图形桌面、或配了 `HEADLESS=1` 的远程服务器：

```bash
PROFILE_DIR=/data/profile \
SERVER_URL=http://127.0.0.1:8788 \
HEADLESS=1 \
INGEST_TOKEN=your_token \
node scripts/pw-collect.mjs
```

`INGEST_TOKEN` 需要在雷达的 `.env` 里设成同一个值，否则回传会被拒绝。建议配 cron 定时跑。

## 隐私边界

- 服务端**不保存任何 Cookie 或账号凭据**，登录态只留在本地 `PROFILE_DIR`。
- 回传的只有帖子的标题、正文、链接与图片地址。
- 抓取频率由脚本控制，请自行控制在合理范围。
