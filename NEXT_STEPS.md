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
| Frontend (sign in / user menu / 3 通道支付按钮) | ✅ 已部署，pricing 页动态隐藏未配置通道 |
| /privacy / /terms 法律页 | ✅ Creem KYC 要求，已上线 |
| README + Skill 文档 | ✅，LS 技术坑已写进 skill reference |

## 最近 5 个 commit

```
cd08434 Add Lemon Squeezy (3rd payment provider) integration ← 今天
9813ee1 Add last_payment_at column (A4) — distinguish first-upgrade from renewal
5b1a24f Security: redact sensitive query params from werkzeug access log
469b6a5 Add /privacy and /terms legal pages (Creem KYC requirement)
afafdbf docs: defer Pro→Team upgrade-diff and refund flow per user decision (2026-06-06)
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

### 6. 写 PayPal webhook（中等优先级）

现在关浏览器前 capture 失败的订单会卡 pending。补一个 webhook 端点：
- PayPal 收到 payment capture → 自动 POST 到我们的 `/api/paypal/webhook`
- 跟 Creem / LS 同 pattern
- **跟 LS 一样要小心**：PayPal webhook 发的 `resource.id` 也是不同的 ID，要按 `custom_id` 反查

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
