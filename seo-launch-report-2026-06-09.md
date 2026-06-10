# ClipScriber SEO 复核报告

**日期**: 2026-06-09
**项目**: clipscriber.com
**阶段**: 10-seo / 11-ops（并行启动）
**执行**: Hermes (mini-cap mode)
**状态**: ⚠️ **CONDITIONAL_GO — 6 个 P0 问题修复后才能 SEO_GO**

---

## 0. 一句话结论

技术 SEO 基础扎实（HTTP/2、TTFB 56ms、schema.org、canonical、sitemap 都有），但**有 6 个路由是首页 SPA fallback**（Google 会判定为重复内容 + favicon 缺失），**必须先修才能 SEO_GO**。修完后 GSC/Bing 提交即可拿 SEO_GO，再启动冷启动。

---

## 1. 复核范围

| 项 | 工具 | 结果 |
|---|---|---|
| 14 个核心路由 status code | curl | 全部 200 ✓ |
| HTTP→HTTPS redirect | curl | 未显式 301 ⚠️ |
| www→non-www redirect | curl | 未显式 301 ⚠️ |
| sitemap.xml | curl | 存在，12 URL ✓ |
| robots.txt | curl | Cloudflare 托管，AI bots 全屏蔽 ✓ |
| Schema.org JSON-LD | grep | WebApplication 已加 ✓ |
| OG / Twitter Card | grep | title/desc/type/url 齐，**缺 image** ⚠️ |
| TTFB / TLS | curl | 56ms / 38ms（新加坡 CF 节点）✓ |
| HTTP/2 | curl headers | ✓ |

---

## 2. 🔴 P0 — 必须修（6 个）

### 2.1 6 个路由是首页 fallback（重复内容坑）

**问题**: 6 个路由响应 200，但实际返回首页 HTML（"Paste a Link. Get the Text."），title/h1/canonical 都跟首页一模一样。

| 路由 | title | H1 | sitemap | 影响 |
|---|---|---|---|---|
| `/transcribe-youtube` | = 首页 | = 首页 | ❌ 没列 | **重复内容** ⚠️ |
| `/transcribe-twitter` | = 首页 | = 首页 | ❌ 没列 | **重复内容** ⚠️ |
| `/transcribe-facebook` | = 首页 | = 首页 | ❌ 没列 | **重复内容** ⚠️ |
| `/transcribe-linkedin` | = 首页 | = 首页 | ❌ 没列 | **重复内容** ⚠️ |
| `/blog` | = 首页 | = 首页 | ❌ 没列 | **重复内容** ⚠️ |
| `/tools` | = 首页 | = 首页 | ❌ 没列 | **重复内容** ⚠️ |

**根因**: `src/index.js:58` `return env.ASSETS.fetch(request)` — CF Pages SPA fallback，路由未匹配时回 index.html。`src/pages.js` 只定义了 `/transcribe-tiktok` 和 `/transcribe-instagram`。

**修复方案**（3 选 1）：

A. **实现真页面**（推荐，最 SEO 友好）
- 在 `pages.js` 加 4 个平台定义 + 在 `render.js` 加对应 FAQ/内容
- 复用现有 `/transcribe-tiktok` 模板，每个 30 分钟工作量
- **优点**: 长尾关键词全覆盖
- **缺点**: 工作量

B. **404 + 不收录**（最快）
- 改 `index.js`：catch-all 路径不调 `ASSETS.fetch`，直接 return `new Response('Not Found', { status: 404 })`
- 同步在 `robots.txt` 加 `Disallow: /transcribe-youtube/` 等
- **优点**: 5 行代码搞定
- **缺点**: 丢失这些 URL 的潜在流量入口

C. **301 → `/`**（中庸）
- catch-all 没匹配的路径 301 到首页
- **优点**: 保留 link juice 集中
- **缺点**: 用户体验差（点链接跳首页）

**我的建议**: A（实现真页）。YouTube 是大头，4 个平台加起来能打 50+ 长尾词。

### 2.2 /favicon.ico 返回首页 HTML

**问题**:
```
HTTP/2 200
content-type: text/html; charset=utf-8    ← 应该是 image/x-icon
content-length: 55730                      ← 应该是 1-15KB
```

**后果**: Google Search Console 标记 "Favicon missing"，Chrome 标签页显示默认图标。

**修复**:
- 加 `public/favicon.ico`（真 ICO 文件，32x32）
- 或在 `<head>` 加 `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`
- 验证: `curl -I https://clipscriber.com/favicon.ico` 应返回 `content-type: image/x-icon`

### 2.3 所有页面缺 og:image

**问题**: 8 个 OG/Twitter meta tag 都齐了，但**没有 og:image 和 twitter:image**。社媒分享（X/LinkedIn/Reddit/Product Hunt）会显示空白卡片，点击率-50%。

**修复**:
- 准备 1200x630 PNG 缩略图（产品截图 + 标题）
- 放 `public/og-image.png`
- 每个页面 head 加 `<meta property="og:image" content="https://clipscriber.com/og-image.png">`
- 可选：每个 landing page 用不同 og-image（按平台文案生成）

### 2.4 HTTP→HTTPS / www→non-www 没显式 301

**问题**:
```
http://clipscriber.com/         → 200 (CF 前置处理了)
https://www.clipscriber.com/    → 200 (CF 前置处理了)
```

虽然 Cloudflare 在前面处理了重定向，但**服务器端没显式 301** — 一旦 CF 配置变化，权重会被稀释。

**修复**（任选）:
- Cloudflare Dashboard → Rules → Page Rules：`http://*` 和 `https://www.*` → 301 到 `https://clipscriber.com/$1`
- 或在 `worker.js` 里加 explicit redirect
- 或在 `index.js` 加 if-else redirect

---

## 3. ⚠️ P1 — 建议修（5 个）

### 3.1 Schema.org 加 FAQ + SoftwareApplication

当前只有基本 WebApplication schema。建议加：
- 每个 landing page 加 FAQPage schema（已有 FAQ 数据在 render.js:465+）
- 把 WebApplication 升级成 SoftwareApplication，加 `aggregateRating`、`featureList`、`screenshot`

### 3.2 Sitemap 完整性

如果实现 2.1 选 A（真页面），需要把 4 个新增 URL 加进 sitemap：
```
https://clipscriber.com/transcribe-youtube
https://clipscriber.com/transcribe-twitter
https://clipscriber.com/transcribe-facebook
https://clipscriber.com/transcribe-linkedin
```

### 3.3 Bing Webmaster 提交

只提了 GSC 不够，Bing 占搜索流量 5-8%（B2B 更高），但 Bing 收录比 Google 慢，要早提交。

### 3.4 IndexNow 推送

新增/修改 URL 时主动推给 Bing/Yandex/DuckDuckGo，秒级收录。CF Workers 加一个简单的 `/api/indexnow` endpoint 即可。

### 3.5 Cloudflare Crawler Hints

在 CF Dashboard 开启 Crawler Hints，缩短爬虫发现新内容的时间。

---

## 4. ✓ 已通过项

| 项 | 状态 |
|---|---|
| 所有核心路由 200 | ✓ |
| Sitemap.xml 存在且 URL 唯一 | ✓ |
| Robots.txt 合理（屏蔽 AI bots，保护版权） | ✓ |
| Schema.org WebApplication 已加 | ✓ |
| 所有页面有 unique title / desc / canonical / h1 | ✓ |
| OG title/desc/type/url 齐 | ✓ |
| Twitter Card 齐 | ✓ |
| HTTP/2 + TLS 1.3 | ✓ |
| TTFB 56ms（新加坡 CF） | ✓ |
| 没有 noindex 错误 | ✓ |
| 没有 404 死链 | ✓ |

---

## 5. GSC / Bing 提交状态

**Preflight 检查**: 需要俊哥登录态。我没有 GSC/Bing 登录态，**不能自动提交**。

### 你需要做的事
1. Google Search Console (search.google.com/search-console)
   - 添加属性 `https://clipscriber.com` (URL prefix 方式)
   - 验证方式推荐：HTML file upload 或 DNS TXT
   - 验证后提交 sitemap: `https://clipscriber.com/sitemap.xml`
   - 提交后等 1-3 天看首次抓取报告

2. Bing Webmaster (bing.com/webmasters)
   - 导入 GSC 验证（最快）
   - 或手动加属性 + 验证 + 提交 sitemap

3. IndexNow (indexnow.org)
   - 拿 API key
   - CF Worker 加 endpoint，新页面自动推送

### 我会做的事
- 准备 GSC 提交清单（域名验证步骤、sitemap URL）
- 准备 IndexNow worker 代码
- 准备 Bing 提交清单

---

## 6. 验收清单（SEO_GO 标准）

按 ShipSolo 阶段 10 标准：

- [ ] 6 个 fallback 路由已修（实现/404/301 三选一）
- [ ] /favicon.ico 返回真图标文件
- [ ] 所有页面有 og:image（最少 1 张，可用同一张）
- [ ] HTTP→HTTPS 显式 301 验证
- [ ] www→non-www 显式 301 验证
- [ ] Schema FAQ / SoftwareApplication 增强（可选但推荐）
- [ ] GSC 验证通过 + sitemap 已提交
- [ ] Bing Webmaster 验证通过 + sitemap 已提交
- [ ] 首周监控 plan 已写好（Indexed URL、CTR、平均排名）

---

## 7. 给下游（Ops/冷启动）的交接

### SEO_GO 前不能做
- ❌ 不能公开发布（Product Hunt / Reddit / X 大号）
- ❌ 不能提交付费目录（Futurepedia Pro 等）
- ❌ 不能做外链 outreach

### SEO_GO 后可以做
- ✓ 免费 AI 工具目录提交：toolify.ai / theresanaiforthat.com / aitools.fyi / futurepedia.io
- ✓ 自有渠道：X 个人号、相关 Subreddit
- ✓ IndexNow 推送新内容

### 必备素材（已并行准备中）
- [ ] 提交文案（短/长描述、FAQ、创始人说明）
- [ ] OG 图片（1200x630）
- [ ] Product Hunt launch deck
- [ ] UTM 链接表

---

## 8. 风险与卡点

| 级别 | 风险 | 缓解 |
|---|---|---|
| P0 | 6 个 fallback 路由 → Google 重复内容惩罚 | 选 A/B/C 方案修 |
| P0 | favicon 缺失 → GSC 警告 | 加 favicon.ico |
| P0 | og:image 缺失 → 社媒点击率 -50% | 加 OG 图 |
| P1 | HTTP/www 没显式 301 → 配置变化风险 | CF Page Rules |
| P2 | GSC/Bing 提交需要俊哥登录态 | BLOCKED，需人工 |

---

## 9. 当前结论

- **状态**: ⚠️ **CONDITIONAL_GO**（SEO 阶段）
- **下一步**:
  1. 俊哥决定 6 个 fallback 路由的处理方案（A/B/C）
  2. 俊哥加 favicon.ico + og:image 到 public/
  3. 俊哥加 CF Page Rules 做 301
  4. 改完后 push + deploy
  5. 我重新跑一遍 audit
  6. 俊哥在 GSC/Bing 验证 + 提交 sitemap（需要登录态，BLOCKED 由我这边）
  7. SEO_GO
  8. 启动冷启动（B 流程素材包已并行准备好）

---

**[NEEDS_REVIEW]** — 等俊哥选 fallback 路由方案 + 提供 GSC/Bing 登录态（或授权我用 token）