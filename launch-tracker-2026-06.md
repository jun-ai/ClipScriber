# ClipScriber Launch Tracker

**日期**: 2026-06-09 启动
**项目**: clipscriber.com
**用途**: 记录每次渠道提交/发布的 URL、时间、文案、UTM、状态、效果

---

## 0. 发布日历

| 日期 | 阶段 | 任务 | 状态 |
|---|---|---|---|
| 2026-06-09 | SEO 复核 | 完成 audit 报告 | ✅ DONE |
| 2026-06-09 | Ops 准备 | 素材包 + UTM 表 + 发布计划 | ✅ DONE |
| 2026-06-10 | SEO 修 P0 | 6 个 fallback 真页面 + favicon + og:image + 301 | ✅ DONE (commit 6537abc, 5c6f36f) |
| 2026-06-10 | SEO 修 P0 | 提交准备：GSC/Bing token 接入点 + IndexNow | ✅ DONE (commit ff37e78) |
| 2026-06-10 | SEO 提交 | GSC sitemap 重提 + 6 新页 URL 检查 | ✅ DONE |
| 2026-06-10 | SEO 提交 | Bing IndexNow 推 18 URL | ✅ DONE |
| 2026-06-10 | SEO 提交 | Bing sitemap 重提 | ⏳ 进行中 |
| 2026-06-10 | Ops 准备 | 8 目录提交包（packet） | ✅ DONE (`seo-submission-packet-2026-06-10.md`) |
| 2026-06-10 | Ops Day 0 | 8 个 AI 工具目录提交 | ❌ **全付费墙**（toolify $99 / TAAFT $300 / aitools.fyi Submission Fee / futurepedia $247-497 / toolpilot + topai + 1000aicollections + aiwith.me 也都付费）。**Plan B 启动**：转 IndieHackers / Reddit / HN / X 真免费渠道 |
| Day +1-3 | Ops 监控 | GSC/GA4/支付后台/Workers error | ⏸️ PENDING |
| Day +3-7 | Ops 社区 | Reddit r/sideproject + HN | ⏸️ PENDING (视情况) |
| Day +7-14 | Ops 周刊 | Ben's Bites / TLDR AI 投稿 | ⏸️ PENDING |
| Day +14+ | Ops PH | Product Hunt launch | ⏸️ PENDING |

---

## 1. 目录提交记录 (Day 0)

**完整提交包**: `seo-submission-packet-2026-06-10.md`（含通用资料 + 每目录步骤 + UTM 表 + 提交后追踪表）

**🚨 2026-06-10 战况**：8 个目录**全部付费墙**（$99 ~ $497），packet 的"8 目录"策略彻底过时。**改走 Plan B：真免费渠道**（见 §2 社区发布记录 + `cold-start-social-posts-2026-06-10.md` 文案）

| # | 目录 | URL | UTM | 提交时间 | 审核状态 | 收录状态 | 备注 |
|---|---|---|---|---|---|---|---|
| 1 | toolify.ai | https://toolify.ai/submit | ?utm_source=toolify | SKIP | SKIP | SKIP | $99 加急 + 免费档无提交入口 |
| 2 | theresanaiforthat.com | https://theresanaiforthat.com/submit | ?utm_source=theresanaiforthat | SKIP | SKIP | SKIP | $300 PPC bonus + 免费档靠爬虫 |
| 3 | aitools.fyi | https://aitools.fyi/submit | ?utm_source=aitools_fyi | SKIP | SKIP | SKIP | "Boost My Tool Submission" 付费服务 |
| 4 | futurepedia.io | https://www.futurepedia.io/submit-tool | ?utm_source=futurepedia | SKIP | SKIP | SKIP | $247 Basic / $497 Verified |
| 5 | toolpilot.ai | https://www.toolpilot.ai/submit | ?utm_source=toolpilot | SKIP | SKIP | SKIP | 付费墙（具体价格未看） |
| 6 | topai.tools | https://www.topai.tools/submit | ?utm_source=topai | SKIP | SKIP | SKIP | 付费墙（具体价格未看） |
| 7 | 1000aicollections | https://1000aicollections.com/submit | ?utm_source=top100aitools | SKIP | SKIP | SKIP | 付费墙（具体价格未看） |
| 8 | aiwith.me | https://aiwith.me/submit | ?utm_source=aiwith | SKIP | SKIP | SKIP | 付费墙（具体价格未看） |

**🚨 经验教训**：2026 AI 工具目录集体收费化（$99 ~ $500 区间），"免费批量提交"是传说。下次做同类项目优先 IndieHackers / Reddit / HN / X 等真免费渠道。

---

## 2. 社区发布记录（Plan B 真免费渠道，替代 8 目录）

> **完整文案**: `cold-start-social-posts-2026-06-10.md`（4 个版本：r/sideproject / r/AItools / Show HN / X 推串）

| # | 平台 | URL | 类型 | UTM | 提交时间 | 状态 | 评论数 | 流量 |
|---|---|---|---|---|---|---|---|---|
| B1 | IndieHackers | https://www.indiehackers.com/post/new | 真实故事 | ?utm_source=indiehackers | TBD | TBD | - | - |
| B2 | r/sideproject | https://www.reddit.com/r/SideProject/submit | Show HN style | ?utm_source=reddit | TBD | TBD | - | - |
| B3 | r/AItools | https://www.reddit.com/r/AItools/submit | Show HN style | ?utm_source=reddit | TBD | TBD | - | - |
| B4 | Hacker News | https://news.ycombinator.com/showhn.html | Show HN | ?utm_source=hackernews | TBD | TBD | - | - |
| B5 | X / Twitter | https://twitter.com/compose/tweet | 5 条推串 | ?utm_source=x | TBD | TBD | - | - |

---

## 3. 周刊投稿记录

| # | 周刊 | 投稿邮箱 | 提交时间 | 状态 | 上线日期 | 流量 |
|---|---|---|---|---|---|---|
| - | Ben's Bites | tips@bensbites.com | TBD | TBD | - | - |
| - | The Rundown AI | tips@therundown.ai | TBD | TBD | - | - |
| - | TLDR AI | tldr@tldrnewsletter.com | TBD | TBD | - | - |
| - | AI Tool Report | TBD | TBD | TBD | - | - |

---

## 4. Product Hunt 准备

| 项 | 状态 | 备注 |
|---|---|---|
| Maker 头像 | TBD | 真人照片，加分 |
| Maker 简介 | TBD | "Solo dev on Cloudflare" |
| OG 图 1200x630 | TBD | §4.5 提到 |
| 5 张产品截图 | TBD | 首页 + 4 个平台着陆页 |
| 30s demo video | TBD | 可选 |
| Tagline (60 字) | ✅ | "Paste a video link. Get AI transcription in 30 seconds. Free 5/mo, Pro $9.99 unlimited." |
| Coming Soon 页 | TBD | PH 平台提前 7 天挂 |
| Hunter | TBD | 自己发 or 找朋友发（自带 100+ upvote 更好） |

---

## 5. 监控指标 (Day 0-7)

### 5.1 SEO
- GSC 索引数: TBD
- GSC 平均排名: TBD
- GSC CTR: TBD
- Bing 索引数: TBD

### 5.2 流量
- GA4 / Plausible UV (总): TBD
- GA4 / Plausible 按渠道拆分:
  - toolify: TBD
  - theresanaiforthat: TBD
  - aitools_fyi: TBD
  - reddit: TBD
  - direct: TBD
  - organic: TBD

### 5.3 转化
- Free 用户总数: TBD
- Pro 付费用户: TBD
- 月经常性收入 (MRR): TBD
- 转化率: TBD

### 5.4 成本
- CF Workers AI 字符用量: TBD
- CF Workers 请求数: TBD
- 域名 + 邮箱: TBD

### 5.5 错误
- Workers error rate: TBD
- 失败 transcription: TBD
- 客服邮件数: TBD

---

## 6. 决策节点

### Week 1 末尾判断
- [ ] 外链收录 >50% (8 个目录至少 4 个收录) → 继续推
- [ ] 外链收录 <25% → 暂停推广，查 SEO 问题
- [ ] Free → Pro 转化 >2% → 健康，加大推广
- [ ] Free → Pro 转化 <0.5% → 重新设计着陆页

### Week 4 末尾判断 (Kill / Iterate / Scale)
- [ ] MRR > $100 且增长 → Scale (Product Hunt + 付费外链)
- [ ] MRR $20-100 → Iterate (改定价/landing page)
- [ ] MRR < $20 → Kill 或 Pivot

---

## 7. 复盘节点

每次渠道动作 7 天后回填：
- 实际流量 vs 预期
- 转化率
- 反馈用户痛点
- 下一步动作

---

**维护人**: Hermes + 俊哥
**更新频率**: 每次提交/发布后 24h 内更新
**复盘会议**: 每周日 8:00 PM