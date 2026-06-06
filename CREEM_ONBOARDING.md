# Creem 接入进度（2026-06-05）

PayPal + Creem 双轨已完成代码层面。Creem 账号 / 产品 / 审核 / Webhook 还没做。

## 已完成（无需你操作）

- `backend/creem.py` — Creem REST API 封装 + Webhook 验签处理
- `backend/db.py` — 加了 `provider` 和 `creem_checkout_id` 列，幂等迁移（不影响 PayPal 已有数据）
- `backend/app.py` — 加了 `/api/creem/create-checkout` 和 `/api/creem/webhook` 路由；`/health` 多了一个 `creem_configured` 字段
- `src/render.js` — pricing 页 PayPal / Creem 双按钮 + `?creem=success` 轮询升级
- `.env` — 加了 5 个 CREEM_* 占位变量，文件 mode 600

## 下一步：你来做 Creem 账号侧

### 1. 注册 + 建 store

1. 打开 https://www.creem.io/ → "Sign in with Google"
2. 引导创建 store，名字用 `ClipScriber`（和站点名一致）
3. 走完 store 设置

### 2. 建 2 个产品（先在 **Test Mode** 建）

Dashboard 右上角有 Mode 切换开关，**先切到 Test**。

每个 plan 建一个产品（**一次性付款 / One-time**，不是订阅）：

| 字段 | Pro 产品 | Team 产品 |
|---|---|---|
| 名称 | ClipScriber Pro | ClipScriber Team |
| 价格 | $8.00 USD | $20.00 USD |
| 类型 | One-time | One-time |
| Tax category | SaaS | SaaS |
| Price includes tax | ✅ 勾选 | ✅ 勾选 |
| 描述 | Unlimited transcriptions, SRT export, priority speed | Everything in Pro + 5 seats + API access |

**记下两个 Product ID**（prod_xxx 开头），等下要填到 .env

### 3. 提交收款审核（仅 Live mode 必做，Test mode 跳过）

1. 切回 **Live mode**
2. Balance → Payout Account → 发起审核
3. 国家选中国，添加支付宝（**英文姓名格式：姓 + 空格 + 名，全大写**）
4. 上传身份证 + 人脸识别
5. **审核前必看**：https://docs.creem.io/faq/account-reviews/account-reviews
6. 等 1-2 天，邮件通知结果

**审核期间可以继续在 Test mode 做联调**——这是 Creem 的好处，测试和生产完全隔离。

### 4. 拿 API Key + Webhook Secret

- **API key**：https://www.creem.io/dashboard/developers
- **Webhook secret**：建 webhook 时 Creem 会生成（见下一步）

### 5. 配 Webhook（**两个 mode 都要配**）

在 Creem Dashboard → **Developers → Webhooks → Add endpoint**：

- 名字：`clipscriber-api`
- URL：`https://api.clipscriber.com/api/creem/webhook`
- 事件（先只勾这些）：
  - `checkout.completed` （一次性付款完成）
  - `subscription.active` （未来如果改订阅制）
  - `subscription.cancelled` （同上）

创建后 Creem 会显示 **Signing secret**——复制下来。

> **本地调试**：用 ngrok 把 8787 暴露成公网 URL，配成 webhook 即可。线上后切回 api.clipscriber.com。

### 6. 填 .env 并重启服务

把以下填到 `/root/projects/clipscriber/.env`（**用 write_file 或 patch，别用 echo heredoc**）：

```bash
CREEM_API_KEY=creem_test_xxxxxxxxxxxxxx     # Test 模式
CREEM_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxx
CREEM_PRODUCT_PRO=prod_xxxxxxxxxxxxxx        # Pro 产品 ID
CREEM_PRODUCT_TEAM=prod_xxxxxxxxxxxxxx       # Team 产品 ID
CREEM_TEST_MODE=true                         # 联调用 true，上线改 false
```

填完后跑：

```bash
systemctl restart clipscriber
sleep 3
curl -s https://api.clipscriber.com/health | python3 -m json.tool
# 期望看到: "creem_configured": true
```

### 7. 端到端测试

1. 打开 https://clipscriber.com/pricing → 登录 Google
2. 点 Creem 按钮（Pro 或 Team）
3. 跳到 `https://www.creem.io/test/checkout/...`
4. 填测试卡号（`4242 4242 4242 4242`，任意 CVV / 任意未来日期）
5. 付款完成 → Creem 跳回 `clipscriber.com/?creem=success`
6. 前端轮询 `/api/auth/me`，应看到 tier 升级为 pro/team
7. `/health` 看 `usage.tier` 是不是变了

### 8. 上线（生产）

1. Creem 审核通过后，拿到 Live 模式的 API key
2. 重建 2 个产品（**Live mode 下建新的**，prod_ ID 会变）
3. 重新配 Webhook（Live 模式 URL 也是 `https://api.clipscriber.com/api/creem/webhook`，但 secret 不同）
4. 改 .env：
   - `CREEM_API_KEY=<live_key>`
   - `CREEM_WEBHOOK_SECRET=<live_secret>`
   - `CREEM_PRODUCT_PRO=<live_prod_id>`
   - `CREEM_PRODUCT_TEAM=<live_prod_id>`
   - `CREEM_TEST_MODE=false`
5. 重启服务
6. 用真实信用卡小额试一次

## 风险点（必须知道）

公众号文 3 里孟健的 **Creem 账号因"数据泄露"被封**。Creem 对个人开发者的风控在收紧，建议：

- **不要把 100% 流量压 Creem**——PayPal 仍是主通道
- **Creem 作为海外补充**（东南亚、部分欧洲用户）
- 如果 Creem 突然封号，至少 PayPal 还在跑
- 用户买完的 user.tier 升在数据库里，**Creem 封号不影响存量付费用户**——只是新用户不能走 Creem 付

## 文档

- Creem 官方文档：https://docs.creem.io/
- 接入参考（公众号文）：https://mp.weixin.qq.com/s/qtthj6wRxU6IrTk833O1Fw
