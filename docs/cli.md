# 命令行工具

除了网页管理区，仓库自带一个 CLI，适合脚本化、批量操作和排查。

```bash
# 源码运行
pnpm tsx src/server/cli.ts <命令>

# Docker 部署
docker exec -it freebie-radar-radar-1 node --no-warnings src/server/cli.ts <命令>
```

| 命令 | 作用 |
|---|---|
| `sources` | 查看全部数据源与最近运行状态（含最近错误、耗时、命中数） |
| `collect [sourceId]` | 立即采集；不传 `sourceId` 则跑全部启用源 |
| `enable <id...>` | 启用指定源 |
| `disable <id...>` | 禁用指定源 |
| `config <id> <json>` | 更新指定源的配置（JSON 字符串） |
| `reclassify` | 重跑规则分类、评分、证据校验与双语去重键（不消耗 AI 额度） |
| `ai-review [limit]` | 批量补审未审条目 |
| `daily [--dry-run]` | 生成或预览每日精选 |
| `digests` | 查看历史每日精选日期 |
| `stats` | 查看分类统计 |
| `diagnose` | 推送筛选与路由命中体检 |
| `obtain [--all]` | 按获取方式与证据规则重算统计 |

## 常见用法

```bash
# 只重跑某个源，确认它能出数据
pnpm tsx src/server/cli.ts collect linuxdo

# 换了提示词口径后，用零成本方式重整存量
pnpm tsx src/server/cli.ts reclassify

# 推送看着不对，先跑体检看是哪一层拦掉的
pnpm tsx src/server/cli.ts diagnose
```
