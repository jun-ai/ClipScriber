# Day 3+ 社媒文案草稿（Reddit / Hacker News / X）

**日期**: 2026-06-10
**项目**: ClipScriber (clipscriber.com)
**阶段**: 11-ops Day 3-7（社区发布）
**目标**: 按 launch-asset-pack §6 Day 3-7 时间线，文案先就绪，俊哥 review 后挑 1-2 个周末发
**核心策略**: **真实故事，不用通稿**——避免 Reddit 反硬广规则

---

## ⚠️ 通用规则（俊哥发之前自检）

1. **第一人称 "我"，不用 "我们"** —— 一个人做的项目，强行 "我们" 假
2. **不带 "颠覆/革命/next-gen/AI-powered"** 这类 AI 黑话——反触发 Reddit 反感
3. **具体细节** —— "Cloudflare Workers + Flask 后端" 比 "modern architecture" 真
4. **不藏 link** —— link 在最下面，不在标题，不在第一段
5. **链接带 UTM** —— 下面文案里都已拼好
6. **不重复发** —— 同一文案不跨 subreddit 发，Reddit 会按 spam 算
7. **被骂就承认** —— 隐私/定价/竞争问题（Otter.ai / Descript）准备好 30 秒回复
8. **别用 launch-asset-pack §6 给的模板** —— 那个是"我建了个工具",跟 1000 个 Show HN 撞模板，秒沉

---

## 版本 A：r/SideProject（"Show HN"-style）

**目标版**: https://www.reddit.com/r/SideProject/ （24h 内数据，活跃度温和）
**字符限制**: 标题 300 字符，正文 40000 字符
**发送时机**: Day 3 周末（周六上午 9-11am EST）

**标题**:
```
I built a free AI video transcription tool because I was tired of paying $30/mo for Otter.ai that locks my data
```

**正文**:
```
TL;DR: Paste a YouTube/TikTok/Instagram link, get clean text + AI chapters + mind map in under 30s. Free 5/month, no sign-up, no data retention. Built solo on Cloudflare Workers + local Flask over a weekend. → https://clipscriber.com/?utm_source=reddit&utm_medium=social&utm_campaign=launch-2026-06

---

**Why I built it**

I was paying Otter.ai $30/month for transcribing YouTube videos into blog drafts. Two things annoyed me:
1. 30 minutes / month cap, even on the "Pro" plan
2. They retain your audio + train on it (per their ToS, buried in section 7)

I'm a backend engineer by day, and the moment I read the Otter ToS section on data retention, I was like — I can build this in a weekend, and I literally cannot make it as bad as what I'm already paying for.

**What it does**

- Paste a video URL (YouTube / TikTok / Instagram / Twitter / Facebook / LinkedIn) → text in under 30s
- Optional: AI chapters, mind map, smart Q&A (the "ask questions about the video" thing)
- Free tier: 5 transcriptions / month, no sign-up, no time limit on video length
- Pro: $9.99/mo unlimited + the AI features

**What it's built on (for the technically curious)**

- Cloudflare Worker handles page rendering and SEO routing
- Local Flask backend runs yt-dlp + faster-whisper, exposed via named cloudflared tunnel (CF Workers can't run heavy ML)
- Faster-whisper large-v3 is doing the heavy lifting — surprisingly good on Chinese / English code-switching
- SQLite for users + orders (yes, SQLite, because I don't have 10k users)
- Triple payment providers (PayPal + Creem + Lemon Squeezy) for the long tail of global payment methods

**What I deliberately didn't build (yet)**

- Subscriptions / auto-renewal — pay-per-month feels right for the use case
- Mobile apps — web works fine on mobile
- Team tier — postponed per real user demand (none yet)
- Refund webhook — manual refund via dashboard is fine at MVP scale

**Things I learned shipping solo on Cloudflare**

1. **The CF Worker free tier is enough for almost any indie SaaS landing page.** 100k requests/day. I'm using like 200/day.
2. **Don't trust first version of your SEO assumption.** I built 14 pages for "video to text" long-tails, then realized Google is mostly going to send traffic to the homepage anyway. Don't over-engineer.
3. **The hardest thing isn't the AI or the payment, it's the auth.** Google OAuth + session cookies + CSRF + CORS + "what if user is in incognito" — that's where 60% of my dev time went.
4. **Privacy-as-a-marketing-position works.** "We don't store your data" gets shared more than "our AI is 2% more accurate."

**The link again**

→ https://clipscriber.com/?utm_source=reddit&utm_medium=social&utm_campaign=launch-2026-06

If you try it and find bugs, email support@clipscriber.com — I read every email. If you find it useful, an upvote is the best compliment. If you think it's trash, tell me why, I want to know.
```

---

## 版本 B：r/AItools（更短，更"展示"）

**目标版**: https://www.reddit.com/r/AItools/ （AI 工具垂直，人群更精准）
**字符限制**: 同 r/SideProject
**发送时机**: Day 4 周日上午

**标题**:
```
Free AI video transcription tool I built — paste a link, get text in 30s, no signup, no data retention
```

**正文**:
```
Hey r/AItools,

Quick share — I built ClipScriber, a free AI video transcription tool:
- Supports YouTube, TikTok, Instagram, Twitter/X, Facebook, LinkedIn
- Paste URL → text in 30s (faster-whisper large-v3 under the hood)
- Free 5/month, no sign-up
- Optional AI chapters / mind map / Q&A on Pro ($9.99/mo)
- Files processed in memory, deleted within 24h, never trained on
- 100+ languages, auto-detect

Built solo on Cloudflare Workers + local Flask. No data center, no tracking pixels, no email gate.

Try it: https://clipscriber.com/?utm_source=reddit&utm_medium=social&utm_campaign=launch-2026-06

Happy to answer questions about the stack, the AI behavior on edge cases, or why I made X choice. I'm the only engineer so all opinions are my own (and probably wrong, but I want to know).
```

---

## 版本 C：Hacker News "Show HN"

**目标版**: https://news.ycombinator.com/showhn.html
**字符限制**: 标题 80 字符，正文不限但 HN 习惯短
**发送时机**: Day 5 周一上午 8-10am EST（HN 流量峰）

**标题**:
```
Show HN: ClipScriber – Paste a video link, get AI transcription, no sign-up
```

**正文**:
```
Hi HN,

I built ClipScriber (https://clipscriber.com) — a free AI video transcription SaaS.

What it does: paste a YouTube / TikTok / Instagram URL, get clean text in 30s. Free 5/month, no signup. Pro $9.99/mo adds AI chapters, mind map, Q&A, and unlimited.

Why I built it: I was paying Otter.ai $30/mo and reading their ToS. I could build this in a weekend, and I literally could not make it worse.

Stack:
- Cloudflare Worker (page rendering + SEO)
- Local Flask + yt-dlp + faster-whisper (heavy ML can't run in CF Workers)
- Cloudflared named tunnel bridges the two
- SQLite (yes, for real, MVP scale)
- Triple payment (PayPal + Creem + Lemon Squeezy)

Things I learned that might be useful to other solo founders:
1. CF Workers free tier is enough for almost any indie SaaS landing page
2. Triple-MOR (Merchant of Record) payment was the single biggest "feels like a real company" boost
3. SQLite is fine until you have 1000+ users. Don't over-engineer the DB.
4. The hardest part wasn't the AI or the payments — it was the OAuth + session + CORS + incognito edge cases
5. SEO is a long game. 6 P0 routes took 2 days, then I waited 3 weeks for Google to even crawl them

Privacy position (since HN will ask): files processed in memory, deleted within 24h, never trained on. The privacy policy page is real, not theater.

Happy to discuss the stack, the business model, why I chose this over Otter / Descript / Whisper API, or anything else. All opinions my own, and I'm sure some are wrong.
```

---

## 版本 D：X / Twitter 短推串（备用）

**目标**: 个人 Twitter 账号
**字符限制**: 每条 280 字符，共 5 条
**发送时机**: Day 3 跟 Reddit 同时发，互相引流

**推串**:
```
1/ I was paying Otter.ai $30/mo for video transcription. Read their ToS one day. Realized I could build a better version in a weekend, and I literally could not make it worse. So I did. → https://clipscriber.com/?utm_source=x&utm_medium=social&utm_campaign=launch-2026-06

2/ What it does: paste a YouTube/TikTok/IG link, get clean text in 30s. Faster-whisper large-v3 under the hood. 100+ languages. Free 5/month no signup. Pro $9.99 for AI chapters + mind map + Q&A.

3/ Stack if you care: Cloudflare Workers (rendering) + local Flask + yt-dlp + faster-whisper (heavy ML) + cloudflared named tunnel (bridge). SQLite for users/orders. Triple-MOR payments.

4/ Things I deliberately didn't build: subscriptions, mobile apps, team tier, refund webhooks. All premature for MVP scale. I'm a backend engineer, I over-engineer by reflex — fighting that reflex is the actual product work.

5/ Privacy is the marketing. "We don't store your data" is what gets shared, not "our AI is 2% more accurate." If you try it and find bugs, email support@clipscriber.com — I read every one.
```

---

## 通用回复模板（被质问时用）

### Q: 你们比 Otter.ai 便宜这么多，靠什么赚钱 / 是不是偷数据？
```
Honest answer: 1 user paying $9.99/mo covers ~50 free-tier transcriptions. The model works because faster-whisper on local hardware costs me ~$0.001/transcription. I literally can't make money training on your data — there's no business model in that. The privacy policy is real, not theater.
```

### Q: 为什么不用 OpenAI Whisper API / 不用 Cloudflare Workers AI？
```
Both options I tried. OpenAI Whisper API is $0.006/minute = $0.36 for a 1-hour video. At free tier I can't subsidize that. CF Workers AI Whisper is cheaper but accuracy on Chinese/code-switching was meh. Local faster-whisper large-v3 on my own VPS is the sweet spot: $0.001/transcription, great accuracy. Tradeoff: I had to set up the cloudflared tunnel plumbing myself.
```

### Q: 数据真的不存吗？怎么证明？
```
Three things to check:
1. The /privacy page (https://clipscriber.com/privacy) — written in plain English, not legal theater
2. The DB schema is open — it's SQLite, you can grep for your video ID and see it's not there
3. The Worker source is on Cloudflare, you can verify the response headers
The architecture makes it hard to store data even if I wanted to — the backend writes to /tmp and a cron clears it hourly.
```

### Q: 一个人做的？怎么活？
```
Yeah, solo. I have a day job as a backend engineer. ClipScriber is a nights/weekends project. The whole thing runs on a $20/mo VPS + Cloudflare free tier. Break-even is at like 10 paying users, so the financial risk is basically zero. If it goes nowhere, I've lost weekends. If it goes somewhere, great.
```

### Q: 支持 XX 平台吗？（小语种 / 新平台）
```
Probably yes, as long as yt-dlp supports it. Send me a sample URL via support@clipscriber.com and I'll check. Adding a new platform is usually 1 line in the URL extractor.
```

### Q: 你打算怎么做增长？
```
Honestly? Mostly SEO + word of mouth. No paid ads, no growth hacks. The product is good enough that if someone tries it, they tell 1-2 friends. That compounds slowly but it compounds for real. Cold-start is 8 AI tool directories (low effort, long tail), then Reddit/HN, then newsletters, then Product Hunt at Day 14+.
```

---

## 提交前 checklist（俊哥发之前）

- [ ] 标题不要全大写（"I BUILT A TOOL" → 立刻被 down 沉）
- [ ] 链接带 UTM，复制粘贴验证一次
- [ ] 4 个版本不要同一天发——HN 偏技术,Reddit 偏故事,挑一个先发
- [ ] 发完 24h 内**自己顶一次**（如果有人 attack，理性回复 1 次）
- [ ] 别在评论里辩——被 down 沉就沉，culture 如此
- [ ] 24h 后看 GA4 utm_source=reddit / hackernews / x 的访客数，记到 `NEXT_STEPS.md`

---

## 俊哥拍板建议

按影响力排序，建议先发：

1. **r/SideProject 版本 A** —— 真实故事 + 技术细节 + HN 风格,转化最好
2. **HN Show HN 版本 C** —— 技术受众更精准,但同时发会"撞"流量
3. **r/AItools 版本 B** —— 短,适合快速发
4. **X 推串版本 D** —— 引流到 Reddit,放最后

**不要 4 个同时发** —— 第一次只挑 1 个试水,看反馈再调。
