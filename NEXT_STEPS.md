# ClipScriber — Next Steps

> **上次更新时间：2026-06-06**  本次会话做完了 Creem Test Mode 全链路（7 个真 bug 全修了）。下次继续从这里起。
>
> ⚠️ 2026-06-06 俊哥拍板：**暂不处理 Pro→Team 补差价 + 退款流程**——升级场景少，MVP 阶段不值得为此搞 Creem 第 3 个产品和 refund webhook。等真有人要退款或嫌差价大再说。

## 当前状态

| 组件 | 状态 |
|---|---|
| 10 个 SEO 页面 | ✅ 线上 |
| 转写后端（Flask + faster-whisper） | ✅ 跑着 |
| 用量限制（2/day） | ✅ 后端 + 前端 |
| Google OAuth 登录 | ✅ 代码完成，未接真 credentials |
| SQLite 用户系统 | ✅ 自动建表 |
| PayPal Orders v2 集成 | ✅ 代码完成，未接真 credentials |
| Frontend (sign in / user menu / PayPal 按钮) | ✅ 已部署 |
| README + Skill 文档 | ✅ |

## 5 个 commit

```
14e247c Security: DEV_AUTH requires localhost, refused in production
7408232 Frontend: Google sign-in + user menu + PayPal flow
6c2763f Add Google OAuth + SQLite users + PayPal integration
afa1562 Add usage limits: 2 transcriptions/day/IP
21bb190 Remove legacy download_api.py
425a704 Initial commit: ClipScriber MVP
```

## ⏰ 下次要做的事（按优先级）

### 1. 切到生产启动（重要！）

**当前运行的是 dev 模式：** `/tmp/run_clipscriber.py` 强制 `DEV_AUTH=***`。
这意味着 `/health` 现在会显示 `dev_auth_enabled: true`，
虽然加了安全门控（DEV_AUTH + localhost 才生效），但生产该切了。

**生产启动命令：**
```bash
cd /root/projects/clipscriber
source venv/bin/activate
export PATH="/root/.deno/bin:$PATH"
# 下面这 6 个变量必须从持久化的地方读（systemd / .env），不能写命令行
unset DEV_AUTH
export GOOGLE_CLIENT_ID="..."
export GOOGLE_CLIENT_SECRET=***   export FLASK_SECRET_KEY=*** 32)"
export PAYPAL_CLIENT_ID="..."
export PAYPAL_SECRET=***   export PAYPAL_BASE_URL="https://api-m.sandbox.paypal.com"   # 上线前改 paypal.com
export SITE_URL="https://clipscriber.com"
python backend/app.py
```

**建议改用 systemd** 持久化（这台 VPS 应该已经有 systemd 在跑 cloudflared），
避免 bash 进程被 kill 就没了。

### 2. 真 Google OAuth 凭证

1. https://console.cloud.google.com/apis/credentials
2. Create OAuth 2.0 Client ID (Web application)
3. Authorized redirect URIs 加：
   - `https://api.clipscriber.com/api/auth/callback`（生产）
   - `http://localhost:8787/api/auth/callback`（本地 dev）
4. 复制 Client ID + Secret，设到 env

**测试：** 浏览器开 `https://clipscriber.com` → 点 "Sign in" → 应该跳 Google → 回来后右上角显示头像

### 3. 真 PayPal 凭证（先用 sandbox 测全流程）

1. https://developer.paypal.com/dashboard/applications
2. Create App（type: Merchant）→ 拿 Client ID + Secret
3. `PAYPAL_BASE_URL=https://api-m.sandbox.paypal.com` 先用这个
4. 准备一个 sandbox buyer 账号测付款（developer.paypal.com 里能创建）

**测试流程：**
1. 登录 Google → 进 /pricing
2. 点 "Buy with PayPal" → 跳 PayPal sandbox → 用 buyer 账号付款
3. 跳回 `https://clipscriber.com/?paypal=success&token=XXX`
4. 期望：alert 弹 "🎉 Payment successful"，用户 tier 变 pro
5. DB 验证：`SELECT * FROM orders WHERE status='completed'` 应该有一条

### 4. 清理 SQLite 测试数据（可选）

DB 里还有 5 个本地测试用户（u_alice、u_bob、u_carol、test_pro、test_user_1）。
他们用假 google_id，不会和真用户冲突，但干净起见可以删：

```python
# 在 backend 目录跑 Python:
from backend import db
c = db.conn()
c.execute("DELETE FROM users")  
c.execute("DELETE FROM orders")
```

### 5. 切到 live PayPal

sandbox 测通后：
- 把 `PAYPAL_BASE_URL` 改成 `https://api-m.paypal.com`
- 在 PayPal 后台切到 Live app（重新拿 client_id/secret）
- 真实信用卡测试一笔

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
│   ├── app.py            Flask 主应用（含所有新端点）
│   ├── auth.py           Google OAuth + session
│   ├── paypal.py         PayPal Orders v2
│   └── db.py             SQLite users + orders
├── src/
│   ├── render.js         Worker HTML 模板（auth UI + PayPal 流程在这）
│   ├── pages.js          10 个 SEO 页面配置
│   └── worker.js         Worker 入口
├── data/
│   └── clipscriber.db    SQLite（gitignore 了）
├── README.md             完整设置文档
└── NEXT_STEPS.md         ← 你正在读这个
```

## 🛠 怎么再次启动（dev 模式）

```bash
cd /root/projects/clipscriber && source venv/bin/activate && \
  export PATH="/root/.deno/bin:$PATH" && exec python /tmp/run_clipscriber.py
```

`/tmp/run_clipscriber.py` 自动设了 `DEV_AUTH=*** + SITE_URL=http://localhost:8787`，
方便本地用 dev-login 端点。

## 🧠 相关 skill（已封装）

`sas-...billing` 在 `~/.hermes/skills/software-development/saas-google-paypal-billing/`。
下次做新 SaaS 可以直接 `skill_view('saas-google-paypal-billing')` 拿完整代码模式。
