# ClipScriber Launch Asset Pack

**日期**: 2026-06-09
**项目**: ClipScriber (clipscriber.com)
**阶段**: 11-ops（SEO 修完后启动实际提交）
**状态**: ⏸️ **HOLD** — 等 SEO_P0 修复后再启动提交（按 ShipSolo 硬闸门）

---

## 1. 基本信息

- 项目名: ClipScriber
- 域名: https://clipscriber.com
- 定位 (tagline): "Paste a Link. Get the Text. Let AI Do the Rest."
- 一句话价值: Turn YouTube, TikTok & Instagram videos into text in seconds. AI-powered, privacy-first, no sign-up.
- 目标用户 (ICP): Content creators, marketers, students, researchers, podcasters
- 价格: Free 5/月 / Pro $9.99/月 (unlimited + AI 章节/思维导图/Q&A)

---

## 2. 上游输入

- SEO 复核报告: `seo-launch-report-2026-06-09.md`
- 项目代码: `~/projects/clipscriber/` (Cloudflare Workers)
- 部署: Cloudflare Pages
- 缺失信息:
  - [PENDING] OG 图片 (1200x630 PNG)
  - [PENDING] Logo (SVG/PNG)
  - [PENDING] 创始人头像 / 真人照片

---

## 3. 本阶段结论

- **状态**: ⏸️ HOLD (等 SEO_GO)
- **决策**: 先修 6 个 P0 SEO 问题 → SEO_GO → 再启动目录提交
- **核心策略**: 
  - **Day 0-3**: 8 个免费 AI 工具目录一次性铺开（白嫖）
  - **Day 3-7**: Reddit / HN 视情况（先观察前3天流量）
  - **Day 7-14**: 周刊投稿（Ben's Bites / The Rundown AI）
  - **Day 14+**: Product Hunt launch（等 SEO 收一波自然流量，避免"发布即峰值"）
- **风险**:
  - P0: SEO 6 个问题不修就提交 = 半成品曝光（skill 明文禁止）
  - P1: 社区硬广被删（Reddit 反硬广）
  - P2: 目录审核被拒（描述不符被退回）

---

## 4. 交付物

### 4.1 短描述 (50 字, 适用于目录卡片)

> Paste a video link or upload a file. Get AI transcription in seconds. Free 5/month, Pro $9.99 unlimited.

### 4.2 长描述 (300 字, 适用于目录详情页 / Reddit / HN)

> ClipScriber turns any YouTube, TikTok, or Instagram video into clean, accurate text using AI. Just paste the URL or drop a video file — no sign-up, no installs, no watermark. Perfect for repurposing content into blog posts, social captions, study notes, podcast transcripts, or research quotes.
>
> Free tier includes 5 transcriptions per month with no time limit on videos. Pro at $9.99/mo unlocks unlimited transcriptions, AI-generated chapters, mind maps, smart Q&A, SRT subtitle export, and priority processing.
>
> Built on Cloudflare's global edge network with Workers AI (Whisper), processing is fast and your data stays private. We never train on your content, never sell your data, and delete uploaded files within 24 hours.
>
> Supports 100+ languages with auto-detection.

### 4.3 创始人说明 (Founder Note, 用于 Product Hunt / "About" 区)

> I'm a solo developer who got tired of paying $30/month for transcription tools that lock your data and limit your minutes. ClipScriber is built lean on Cloudflare's edge — no servers, no storage, no tracking. Just paste a link, get text. Privacy-first because I'm a privacy-conscious user myself.
>
> If you find it useful, the best compliment is a Product Hunt upvote or a Reddit share. If you hate it, hit me up on X — I read every reply.

### 4.4 FAQ (12 条, 适用目录/Product Hunt/着陆页)

1. **How accurate is the transcription?**
   Powered by OpenAI Whisper on Cloudflare Workers AI. Accuracy 95%+ on clear English audio. Results depend on audio quality, accents, and background noise.

2. **Which platforms are supported?**
   YouTube, TikTok, Instagram (Reels & Posts), Twitter/X, Facebook, LinkedIn, and any direct video URL (.mp4, .mov, .webm up to 500MB).

3. **How long can my video be?**
   Free: up to 30 minutes. Pro: up to 3 hours. Team: no limit.

4. **Do I need to sign up?**
   No. Paste a link and get text instantly. Sign-up only required for Pro plan and to save history.

5. **What languages are supported?**
   100+ languages with auto-detection: English, Spanish, French, German, Japanese, Korean, Chinese, Arabic, Hindi, Portuguese, Russian, and many more.

6. **Can I download the transcript?**
   Yes — copy to clipboard or download as .txt or .srt (with timestamps).

7. **Is my data private?**
   Yes. Uploaded files are processed in memory and deleted within 24 hours. We never train on your content. See Privacy Policy for details.

8. **Can I use transcripts commercially?**
   Yes. You retain 100% ownership of the transcript and source content. Use them anywhere — blogs, books, courses, social posts.

9. **What's the difference between Free and Pro?**
   Free: 5 transcriptions/month, 30-min video limit, basic features. Pro ($9.99/mo): unlimited, 3-hour limit, AI chapters, mind maps, Q&A, SRT export, priority queue, no ads.

10. **How does Pro billing work?**
    Pay via PayPal, Creem (Alipay for China), or Lemon Squeezy. Cancel anytime, pro-rated refund within 7 days.

11. **Can I cancel anytime?**
    Yes. One-click cancel from your account. No email gymnastics.

12. **Do you offer refunds?**
    7-day money-back guarantee, no questions asked. Email support@clipscriber.com.

### 4.5 关键卖点 (Bullet Points, 用于目录卡片)

- ⚡ **Instant** — Most videos transcribed in under 30 seconds
- 🎯 **Accurate** — Whisper AI, 95%+ accuracy on clear audio
- 🌍 **100+ Languages** — Auto-detect, no manual selection
- 🔒 **Private** — Files deleted in 24h, never trained on
- 💰 **Free Tier** — 5/month, no credit card
- 🚀 **No Sign-up** — Paste link, get text, done

### 4.6 平台标签 (用于目录分类)

- `transcription`
- `video-to-text`
- `ai-tools`
- `content-creation`
- `productivity`
- `speech-to-text`
- `whisper`
- `youtube-tools`
- `tiktok-tools`
- `podcast-transcription`

### 4.7 目标关键词 (用于 SEO 描述)

主词: video to text, transcribe video, ai transcription
长尾: tiktok to text, youtube to text, instagram reel to text, video to srt, tiktok downloader, podcast transcript

---

## 5. UTM 链接表 (按渠道独立追踪)

```
基础 URL: https://clipscriber.com/

| 渠道             | utm_source        | utm_medium   | utm_campaign        | 完整 URL |
|------------------|-------------------|--------------|---------------------|----------|
| Toolify          | toolify           | directory    | launch-2026-06      | https://clipscriber.com/?utm_source=toolify&utm_medium=directory&utm_campaign=launch-2026-06 |
| Theresanaiforthat| theresanaiforthat | directory    | launch-2026-06      | https://clipscriber.com/?utm_source=theresanaiforthat&utm_medium=directory&utm_campaign=launch-2026-06 |
| Aitools.fyi      | aitools_fyi       | directory    | launch-2026-06      | https://clipscriber.com/?utm_source=aitools_fyi&utm_medium=directory&utm_campaign=launch-2026-06 |
| Futurepedia      | futurepedia       | directory    | launch-2026-06      | https://clipscriber.com/?utm_source=futurepedia&utm_medium=directory&utm_campaign=launch-2026-06 |
| Toolpilot        | toolpilot         | directory    | launch-2026-06      | https://clipscriber.com/?utm_source=toolpilot&utm_medium=directory&utm_campaign=launch-2026-06 |
| 1000+ AI Tools   | top100aitools     | directory    | launch-2026-06      | https://clipscriber.com/?utm_source=top100aitools&utm_medium=directory&utm_campaign=launch-2026-06 |
| Reddit r/sideproject | reddit         | social       | launch-2026-06      | https://clipscriber.com/?utm_source=reddit&utm_medium=social&utm_campaign=launch-2026-06 |
| Hacker News      | hackernews        | social       | launch-2026-06      | https://clipscriber.com/?utm_source=hackernews&utm_medium=social&utm_campaign=launch-2026-06 |
| Product Hunt     | producthunt       | launch       | launch-2026-06      | https://clipscriber.com/?utm_source=producthunt&utm_medium=launch&utm_campaign=launch-2026-06 |
| X / Twitter      | x                 | social       | launch-2026-06      | https://clipscriber.com/?utm_source=x&utm_medium=social&utm_campaign=launch-2026-06 |
| Newsletter (Ben's Bites) | bensbites  | newsletter   | launch-2026-06      | https://clipscriber.com/?utm_source=bensbites&utm_medium=newsletter&utm_campaign=launch-2026-06 |
```

UTM 命名规范:
- `utm_source`: 渠道名（小写无空格）
- `utm_medium`: directory / social / launch / newsletter / paid
- `utm_campaign`: launch-2026-06（首次发布统一）

---

## 6. 渠道发布计划

### Day 0 — 目录铺开（SEO 修完后当天）

**目标**: 让 8 个 AI 工具目录收录，建立初始外链

**操作清单**:
1. [ ] toolify.ai → https://toolify.ai/submit
2. [ ] theresanaiforthat.com → https://theresanaiforthat.com/submit
3. [ ] aitools.fyi → https://aitools.fyi/submit
4. [ ] futurepedia.io → https://www.futurepedia.io/submit-tool
5. [ ] toolpilot.ai → https://www.toolpilot.ai/submit
6. [ ] topai.tools → https://www.topai.tools/submit
7. [ ] 1000aicollections.com → 国内目录
8. [ ] aiwith.me → 国内目录

**每个目录提交**:
- 短描述（§4.1）
- 长描述（§4.2）
- Logo + OG 图片（等修完）
- 类别: Productivity / Content Creation / Video
- 标签: §4.6
- 价格: Freemium
- 官网 URL: 带 UTM 的（§5）

### Day 1-3 — 监控反馈

**观察**:
- GSC 抓取是否报错
- 目录是否收录（手动查每个目录的搜索）
- 是否有用户注册/付费转化（Stripe/PayPal/Creem/LemonSqueezy 后台）
- Cloudflare Workers AI 用量（控制成本）

### Day 3-7 — 社区发布（视情况）

**Reddit**（r/sideproject, r/InternetIsBeautiful, r/AItools）:
- **必须** 真实用户故事，不是硬广
- 文案模板（不要复制粘贴，要按子版改）:
  > "I built a free AI transcription tool for video creators. Here's what I learned shipping solo on Cloudflare Workers."
  > - 1 paragraph: 痛点
  > - 1 paragraph: 怎么解决
  > - 1 paragraph: 踩过的坑
  > - 1 line: link (with UTM)

**Hacker News**:
- "Show HN: ClipScriber — paste a video link, get AI transcription, no sign-up"
- 准备好被质问的答案（隐私、定价、为什么比 Otter.ai 便宜）

### Day 7-14 — 周刊投稿

**目标**: Ben's Bites / The Rundown AI / AI Tool Report / TLDR AI

**投稿文案**（150 字以内）:
> ClipScriber: Paste a YouTube/TikTok link, get AI transcription in 30s. Free tier (5/mo, no signup). Pro $9.99/mo for unlimited + AI chapters, mind maps, SRT export. Built on Cloudflare Workers AI (Whisper), privacy-first, no training on your data. 100+ languages.

**联系人**: 这些周刊大多有 submissions@ / tips@ 邮箱，或 Twitter DM 创始人。

### Day 14+ — Product Hunt Launch

**为什么放最后**:
- 等 SEO 收一波自然流量 → Product Hunt 流量进来时有内容支撑
- 避免"发布即峰值"曲线（launch day 1000 UV，day 2 50 UV）
- 提前 7 天在 PH 平台做 "Coming Soon" 页积累订阅

**必备素材**:
- [ ] Maker 头像 + 真人照片
- [ ] 1200x630 OG 图
- [ ] 5 张产品截图
- [ ] 30s demo video（可选但加分）
- [ ] Tagline + 一句话 + 长描述

---

## 7. 首周监控清单 (Day 0-7)

### 7.1 SEO 监控
- [ ] GSC 每日检查 (索引数、CTR、平均排名、错误)
- [ ] Bing Webmaster 同上
- [ ] Cloudflare Crawler Hints 是否开启
- [ ] 检查 /transcribe-* fallback 路由是否被 GSC 警告

### 7.2 流量监控
- [ ] GA4 / Plausible 实时 UV
- [ ] 每个 UTM 来源的独立访客数
- [ ] 跳出率、停留时间

### 7.3 转化监控
- [ ] Free → Pro 转化漏斗
- [ ] 各支付渠道收入 (PayPal / Creem / LemonSqueezy)
- [ ] AI API 成本 (CF Workers AI 按字符收费)

### 7.4 错误监控
- [ ] CF Workers error rate
- [ ] 失败的 transcription 请求
- [ ] 用户报错邮件 (support@clipscriber.com)

### 7.5 社区监控
- [ ] Reddit / HN / X 提及
- [ ] Product Hunt 评论
- [ ] 目录收录状态

---

## 8. 验收清单 (skill 标准)

按 ShipSolo 阶段 11 标准：

- [ ] **首周只选 2-3 个主渠道** — 实际：Day 0-3 只铺目录，Day 3+ 才社区
- [x] **每个外发内容需人工确认** — 俊哥 review 后才点提交
- [x] **必须带 UTM** — §5 已建表
- [x] **不能刷屏/垃圾外链** — 不发评论 spam、不买外链

---

## 9. 下游交接

### 给俊哥的最小必要信息

**等 SEO 修完后做的事**（按顺序）:
1. 准备 OG 图片（1200x630 PNG）+ Logo（SVG）
2. 按 §6 Day 0 清单提交 8 个目录（每个 5 分钟，共 40 分钟）
3. 每日检查 §7 监控项
4. Day 3 后告诉我 Reddit/HN 是否发，按反馈调整

**我现在没法做的**:
- ❌ 不能登录俊哥的目录账号（需要登录态）
- ❌ 不能代发 Reddit/HN（社区账号是俊哥人格）
- ❌ 不能登录 GSC/Bing 提交 sitemap
- ❌ 不能生成 OG 图片（缺设计工具）

**下一步启动**:
- 俊哥修完 6 个 P0 SEO 问题 → 我重新 audit → SEO_GO → 启动 §6 目录提交

---

## 10. 风险与缓解

| 级别 | 风险 | 缓解 |
|---|---|---|
| P0 | SEO 6 个问题未修就提交 → 半成品曝光 | 等 SEO_GO 才启动 |
| P0 | Reddit 硬广被删 → 账号被 ban | 用真实故事不用通稿 |
| P1 | 目录审核被拒 → 描述不符 | 按各目录 review 标准改 |
| P1 | Product Hunt 失败 → 浪费 1 周 | 14 天后再做，先让 SEO 收流量 |
| P2 | AI API 成本爆 → 用户多了账单失控 | CF Workers AI 按字符计费，加 rate limit |
| P2 | 隐私问题被 Reddit 质问 | 准备好 robots.txt + Privacy Policy 引用 |

---

**[HOLD]** — 等 SEO 6 个 P0 修完、OG 图和 Logo 备齐后再启动实际提交。

素材包本身已完成（§1-§9），俊哥可以提前 review 文案、改 tagline、决定要不要改描述。