# ClipScriber — Next Steps

> **上次更新时间：2026-06-10 下午**
> 本次会话把 **AI features（MiniMax-M3 三件套）+ Day 0 冷启动** 全部解锁。
> 3 个 commit 入仓：`c10b6cb`（AI 代码）/`f0e0783`（归档两份 ops 报告）/`fb97f67`（Day 0 提交指南）。
> launch-asset-pack 的 HOLD 解除——SEO P0 6 路由验证通过、OG 图/Logo/Favicon 全部就位、8 目录提交指南 cold-start-submission-guide-2026-06-10.md 已备齐，俊哥手动提交（40 分钟）即可开闸。
>
> ⚠️ 2026-06-06 俊哥拍板：**暂不处理 Pro→Team 补差价 + 退款流程**——升级场景少，MVP 阶段不值得为此搞 Creem 第 3 个产品和 refund webhook。等真有人要退款或嫌差价大再说。

## 当前状态

| 组件 | 状态 |
|---|---|
| 10 个 SEO 页面 | ✅ 线上 |
| 转写后端（Flask + faster-whisper） | ✅ 跑着 |
| 用量限制（2/day） | ✅ 后端 + 前端 |
| Google OAuth 登录 | ✅ 代码完成 + 真 credentials（俊哥 Gmail） |
| SQLite 用户系统 | ✅ 自动建表 + `last_payment_at` 列 |
| PayPal Orders v2 集成 | ✅ 真测试过（sandbox 走通）+ 俊哥 Gmail 是 pro |
| Creem 集成 | ✅ Test Mode 全链路通，**KYC 仍卡**（3 个月再申请冷却） |
| **Lemon Squeezy 集成** | ✅ **2026-06-09 完成** — 代码 + 真测试（order id=12, ¥58）|
| **PayPal webhook** | ✅ **2026-06-09 完成** — 8 个测试场景通过，**待手动配置 PAYPAL_WEBHOOK_ID** |
| Frontend (sign in / user menu / 3 通道支付按钮) | ✅ 已部署，pricing 页动态隐藏未配置通道 |
| /privacy / /terms 法律页 | ✅ Creem KYC 要求，已上线 |
| SQLite 测试数据 | ✅ **2026-06-09 已清理**（11 用户→1，12 orders→5）|
| **AI features (MiniMax-M3)** | ✅ **2026-06-10 完成** — chapters / mindmap / Q&A 三件套，Q&A 限 Pro+ |
| **6 个 SEO P0 路由** | ✅ **2026-06-10 验证通过** — 实测 /transcribe-youtube/twitter/facebook/linkedin + /blog + /tools 全部 200 + 真实内容（commit `6537abc` 当天已修）|
| **Day 0 冷启动** | 🟡 **2026-06-10 解锁** — 提交指南 `cold-start-submission-guide-2026-06-10.md` 备齐，俊哥正在提交 8 目录 |
| README + Skill 文档 | ✅，LS 技术坑已写进 skill reference |

## 最近 5 个 commit

```
fb97f67 docs: Day 0 cold-start submission guide (8 directories, 40 min) ← 今天
f0e0783 docs: archive 2026-06-09 launch-asset-pack + seo-launch-report ← 今天
c10b6cb feat: add MiniMax-M3 AI features (chapters, mindmap, Q&A) ← 今天
665895d Ops: 8-directory submission packet + tracker update
ff37e78 SEO submission prep: IndexNow endpoint + GSC/Bing verification meta
```

## ✅ 今天（2026-06-10）做完的事

1. **AI features 三件套（MiniMax-M3）** — commit `c10b6cb`（+255 行）
   - 新模块 `backend/ai.py`（155 行）：OpenAI 兼容客户端 + `_extract_json()` 处理 M3 思维链前导输出
   - 3 个新路由：`POST /api/ai/{chapters,mindmap,qa}`（Q&A 限 Pro+，free 返 402 `pro_required`）
   - `DAILY_LIMIT` 从 2 调到 5（Free tier 配额放宽）
   - `MINIMAX_API_KEY` 走 `.env`（systemd EnvironmentFile，**no quotes**）
   - `/api/health` 加 `ai_configured` 字段
2. **SEO P0 6 路由 audit** — 全部 200 + 真实内容
   - 实测 `/transcribe-{youtube,twitter,facebook,linkedin}` + `/blog` + `/tools`
   - 每路由的 title/h1/canonical/features 全部路由特定（diff 首页 ≠ fallback）
   - commit `6537abc` 当天已修，本次只是确认状态
3. **2 份 ops 报告归档** — commit `f0e0783`
   - `launch-asset-pack-2026-06-09.md`（Day 0-14 渠道计划 + UTM 表 + copy 块）
   - `seo-launch-report-2026-06-09.md`（CONDITIONAL_GO 当时的 audit 报告）
4. **Day 0 提交指南** — commit `fb97f67`（173 行 markdown）
   - `cold-start-submission-guide-2026-06-10.md` — 8 目录逐一填写说明 + 通用 copy 块 + UTM 链接 + 提交后监控 checklist
5. **launch-asset-pack HOLD 解除**
   - 解锁条件全部 ✅：SEO / OG / Logo / Copy / UTM
   - 仅剩 ⏳ 创始人头像 + 5 张产品截图 + 30s demo（**Day 14+ PH 才用**）
6. **8 目录铺开尝试 → 全付费墙**（教训已记入 launch-tracker）
   - 战况: toolify $99 / TAAFT $300 / aitools.fyi Submission Fee / futurepedia $247-497 / toolpilot+topai+1000aicollections+aiwith.me 也都付费
   - **决策**: 放弃目录路线,转 Plan B 真免费渠道（IndieHackers / Reddit / HN / X）
   - **教训**: 2026 AI 工具目录集体收费化,"免费批量提交"是传说,下次优先 Reddit/HN/IH

## ⏰ 下次要做的事（按优先级）

### 1. 🟡 Day 0 冷启动（**俊哥正在做**，40 分钟）
按 `cold-start-submission-guide-2026-06-10.md` 提交 8 目录：
- toolify.ai / theresanaiforthat.com / aitools.fyi / futurepedia.io / toolpilot.ai / topai.tools / 1000aicollections.com / aiwith.me
- 提交完一个就标记，完事喊我接手 Day 1-3 监控

### 2. 🟡 Day 1-3 监控（提交完我接手）
- 每天查 GSC + Bing Webmaster 索引数、CTR、错误
- 8 个目录里手动搜 "ClipScriber"，记录收录时间
- GA4 看每个 utm_source 的独立访客 + 跳出率
- 关注 `support@clipscriber.com` 有没有目录引来的用户问询

### 3. 🟢 Day 3 社媒文案（**草稿已就绪**，等俊哥 review）
`cold-start-social-posts-2026-06-10.md` — 含 r/sideproject / r/AItools / Show HN / X 4 个版本。俊哥 review 后挑 1-2 个 Day 3 周末发。

### 4. 🟢 Day 7+ 周刊投稿（视情况）
- Ben's Bites / The Rundown AI / TLDR AI 的 150 字模板在 `launch-asset-pack-2026-06-09.md` §6 Day 7-14

### 5. 🔵 Day 14+ Product Hunt 准备（不急）
- 真人头像 + 5 张产品截图 + 30s demo video
- PH 平台"Coming Soon"页提前 7 天挂

### 6. 确认 LS KYC 状态（**俊哥说先不管**）

LS KYC 2026-06-08 提交（当时 UI 403 但 backend 显示 in_review）。24-48h 应有结果。
**2026-06-10 俊哥拍板：先不管 Day 0 启动优先。** LS KYC 复查延后到 Day 3+ 监控顺带做。

**怎么查：**
1. 浏览器登录 lemonsqueezy.com Dashboard
2. 看右上角头像 → Settings → Store activation
3. 如果显示 "Activated" → 可以切 live（见下方"切 LS 到 Live"）
4. 如果还是 "Pending" → 等

### 7. 清理 SQLite 测试数据（**2026-06-09 已完成**，划掉）

DB 里 11 个 dev 用户 + 5 个 Creem expired orders + 1 个 PayPal expired：

```python
# 在 backend 目录跑 Python:
from backend import db
c = db.conn()
c.execute("DELETE FROM users WHERE google_id LIKE 'u_%' OR google_id LIKE 'test%' OR google_id IN ('g123','g456')")
c.execute("DELETE FROM orders WHERE status='expired'")
```

**保留：** yjun44205@gmail.com 用户（你）+ 它的 1 个 LS 完成订单（id=12）

### 3. 切 LS 到 Live（KYC 通过后）

`backend/lemonsqueezy.py` 已经按 live/test 双模式写好，KYC 一过只需：

1. LS Dashboard → Settings → API → 创建 **Live** API key（不是 test）
2. 创建 **Live** Webhook（URL 还是 `https://api.clipscriber.com/api/lemonsqueezy/webhook`）
3. `.env` 替换：
   - `LEMONSQUEEZY_API_KEY=live_xxx`（原来是 test_xxx）
   - `LEMONSQUEEZY_WEBHOOK_SECRET=新 secret`
4. `systemctl restart clipscriber`
5. `/health` 看 `lemonsqueezy_configured: true` 不变即可（不区分 test/live）

⚠️ **不要删 test 凭证** — 留作回归测试用。代码层面靠 URL 前缀自动判别模式。

### 4. 切 Creem 到 Live（最早 2026-08 后）

Creem KYC 被拒后有 3 个月冷却期，**最早 2026-08 才能再申请**。届时：
- 走 `references/creem-live-mode-kickoff.md` 流程
- Creem 走 Alipay（不需要 PayPal），个人路径

### 5. 切 PayPal 到 Live（不急）

PayPal 一直能用 sandbox。什么时候有真实付费用户再切：
- `PAYPAL_BASE_URL=https://api-m.paypal.com`（去掉 .sandbox）
- PayPal Dashboard 切到 Live app，重新拿 client_id/secret

### 6. PayPal webhook ✅ 已完成（2026-06-09）

代码 commit `6dc945c`，本地 8 个测试场景全通过：
- ✅ fallback 路径（order_id miss → custom_id 匹配）
- ✅ 幂等重试（订单已完成 → 200 OK noop，`last_payment_at` 不漂移）
- ✅ 直接 order_id 匹配
- ✅ 4 个错误路径（bad custom_id / status=PENDING / unknown plan_id / 缺 custom_id）

**还差一步手工配置才能线上生效：**

```
1. 浏览器开 https://developer.paypal.com/dashboard/webhooksSimulator/
2. （或 Dashboard → Apps → 你的 App → Webhooks → Add Webhook）
3. URL: https://api.clipscriber.com/api/paypal/webhook
4. Event types: 勾选 PAYMENT.CAPTURE.COMPLETED
5. 保存后 PayPal 会显示一个 Webhook ID
6. 把 Webhook ID 加到 .env:
   PAYPAL_WEBHOOK_ID=WH-XXXXXXXXXX
7. systemctl restart clipscriber
8. 用 PayPal 的 "Webhook Simulator" 模拟一次 PAYMENT.CAPTURE.COMPLETED
   验证：tail -f /var/log/clipscriber 或 journalctl -u clipscriber -f
   应该看到 "PayPal capture XXX completed -> user XXX upgraded to pro"
```

⚠️ **没设 PAYPAL_WEBHOOK_ID 之前**，所有 webhook 会返回 401（这是设计，故意 fail-closed）。

### 7. 恢复 Pro→Team 差价升级（等用户问再说）

2026-06-06 俊哥拍板 MVP 阶段不做。什么时候用户问"能不能升级 Team"，再做。

## 📦 可选改进（不急）

| 项目 | 复杂度 | 说明 |
|---|---|---|
| ~~Pro→Team 差价升级~~ | 中 | **俊哥 2026-06-06 决定暂不做**，场景少 |
| ~~退款流程 + refund.created webhook~~ | 中 | **俊哥 2026-06-06 决定暂不做**，MVP 阶段手动 Dashboard 退 |
| ~~过期 pending 订单清理 cron~~ | 低 | DB 现在有 6 个孤儿 pending，不影响功能但乱 |
| PayPal webhook | 中 | 关闭浏览器前 capture 失败的兜底 |
| systemd 服务 | 低 | 进程挂了自动重启（已做 2026-06-05） |
| admin 端点手动改 tier | 低 | `POST /api/admin/users/<id>/tier` 调 db.set_user_tier |
| 订阅模式 | 高 | 现在是 Order 不是 Subscription，没法自动续费 / 退订 |
| 邮件通知 | 中 | 付款成功发邮件、提醒续费 |

## 🔑 关键文件位置

```
~/projects/clipscriber/
├── backend/
│   ├── app.py              Flask 主应用（含所有 provider 端点）
│   ├── auth.py             Google OAuth + session
│   ├── paypal.py           PayPal Orders v2
│   ├── creem.py            Creem checkout + webhook
│   ├── lemonsqueezy.py     LS checkout + webhook（仿 Creem 模式）
│   └── db.py               SQLite users + orders（含 last_payment_at）
├── src/
│   ├── render.js           Worker HTML 模板（auth UI + 3 通道支付按钮在这）
│   ├── pages.js            10+ 个 SEO 页面配置
│   └── worker.js           Worker 入口
├── data/
│   └── clipscriber.db      SQLite（gitignore 了）
├── scripts/
│   └── set_creem_test_env.py    Creem test/live env 切换脚本
├── README.md               完整设置文档
└── NEXT_STEPS.md           ← 你正在读这个
```

## 🛠 服务管理（systemd）

```bash
# 状态
systemctl status clipscriber

# 重启（改了 backend 代码后）
systemctl restart clipscriber && journalctl -u clipscriber -f

# 看日志（实时）
journalctl -u clipscriber -f --since "5 min ago"

# 改 .env 后必须重启（Flask 不热加载）
```

**systemd unit 在** `/etc/systemd/system/clipscriber.service`，
读 `/root/projects/clipscriber/.env`（chmod 600）。

## 🧠 相关 skill（已封装）

| Skill | 何时加载 |
|---|---|
| `clipscriber-project` | 整个项目的入口，含架构 / systemd / OAuth 模式 |
| `clipscriber-project/references/lemonsqueezy-integration-pitfalls.md` | LS 接入技术踩坑（webhook ID 不匹配等 5 个坑）|
| `clipscriber-project/references/lemon-squeezy-onboarding.md` | LS dashboard onboarding（KYC/税务/PayPal 绑卡）|
| `clipscriber-project/references/creem-live-mode-kickoff.md` | Creem 切 live 模式（Alipay 个人路径）|
| `clipscriber-project/references/auth-paypal-pattern.md` | Google OAuth + PayPal Orders v2 代码模式 |
| `saas-google-paypal-billing` | 通用 SaaS OAuth + PayPal 模式，下次做新 SaaS 可复用 |

下次接新支付通道（Stripe / Paddle / 微信）时，**先看 `lemonsqueezy-integration-pitfalls.md` 的 5 个坑**，大概率有同类陷阱。
