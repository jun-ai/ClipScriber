# ClipScriber — Next Steps

> **上次更新时间：2026-06-09 中午**  
> 本次会话把 **Lemon Squeezy（第三支付通道）** 从无到有做完 + 真测试了一笔支付。  
> 所有 LS 代码 commit `cd08434`（473 行新增），包括一次 webhook ID 不匹配的真 bug 修复。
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
| SQLite 测试数据 | ✅ **2026-06-09 已清理**（11 用户→1，12 orders→5） |
| README + Skill 文档 | ✅，LS 技术坑已写进 skill reference |

## 最近 5 个 commit

```
6dc945c Add PayPal webhook handler for PAYMENT.CAPTURE.COMPLETED ← 今天
cd08434 Add Lemon Squeezy (3rd payment provider) integration ← 今天
939b9d9 docs: update NEXT_STEPS.md — LS done, prioritize KYC check + DB cleanup
9813ee1 Add last_payment_at column (A4) — distinguish first-upgrade from renewal
5b1a24f Security: redact sensitive query params from werkzeug access log
```

## ✅ 今天（2026-06-09）做完的事

1. **Lemon Squeezy 后端模块** `backend/lemonsqueezy.py`（312 行）— 仿 Creem 的 redirect 模式
2. **2 个新路由**：`POST /api/lemonsqueezy/create-checkout` + `POST /api/lemonsqueezy/webhook`
3. **DB schema 迁移**：`orders` 表加 `ls_checkout_id` 列（带 unique index）
4. **3 个新 db 函数**：`create_ls_order` / `get_order_by_ls_id` / `mark_ls_order_completed` + 2 个 webhook 助手
5. **前端按钮**：pricing 页加柠檬黄 LS 按钮 + 动态显示逻辑支持 3 个 provider
6. **修了一个真 bug**：LS webhook 发的 `data.id` 是 **order id（数字 "8642452"）**，不是 create-checkout 时存的 **checkout id（UUID）**。修复 = webhook handler 按 `meta.custom_data.google_id + plan_id` 反查 pending 订单
7. **真测试一笔**：俊哥用测试卡 4242 付了 ¥58，order id=12 进库，tier 升 pro，last_payment_at 设好
8. **Worker 部署**：clipscriber.com /pricing 现在显示 3 个按钮（PayPal + Creem + LS）
9. **LS 技术坑写进 skill**：新建 `references/lemonsqueezy-integration-pitfalls.md`（5 个真坑）
10. **DB 测试数据清理**：11 用户→1，12 orders→5，备份 `data/clipscriber.db.bak-20260609-125915`
11. **PayPal webhook 端点** `POST /api/paypal/webhook`（commit `6dc945c`，8 个测试场景全过）：
    - Asymmetric 验签（调 PayPal `/v1/notifications/verify-webhook-signature`）
    - 两级匹配：`supplementary_data.related_ids.order_id` → fallback `custom_id`
    - 幂等：已 completed 的订单 noop，不覆盖 `last_payment_at`
12. **`db.get_user` bug 修复**：现在也返回 `last_payment_at` 字段（之前漏了）

## ⏰ 下次要做的事（按优先级）

### 1. 确认 LS KYC 状态（先看）

LS KYC 2026-06-08 提交（当时 UI 403 但 backend 显示 in_review）。24-48h 应有结果。

**怎么查：**
1. 浏览器登录 lemonsqueezy.com Dashboard
2. 看右上角头像 → Settings → Store activation
3. 如果显示 "Activated" → 可以切 live（见步骤 3）
4. 如果还是 "Pending" → 等

### 2. 清理 SQLite 测试数据（建议做，5 分钟）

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
