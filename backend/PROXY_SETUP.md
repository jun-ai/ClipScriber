# TikTok Proxy Setup

The download API supports residential proxies to bypass TikTok's WAF blocking.

## When needed

Without a residential proxy, TikTok URLs will fail to download because
our server's datacenter IP is blocked by Slardar WAF. YouTube, Instagram,
and file upload work fine without a proxy.

## How to configure

Set the `TIKTOK_PROXY` environment variable before starting the download API:

```bash
# Format: http://username:password@host:port
export TIKTOK_PROXY="http://user:pass@resi-proxy.example.com:10000"
cd ~/projects/clipscriber
venv/bin/python backend/download_api.py
```

Or pass it inline:

```bash
TIKTOK_PROXY="http://user:pass@host:port" \
  venv/bin/python backend/download_api.py
```

## Recommended providers (Chinese payment accepted)

| Provider | Price | Notes |
|----------|-------|-------|
| 快代理 | ¥30/月 | Static residential, low cost, easy to start |
| 太阳HTTP | ¥5-10/天 | Dynamic residential pool |
| 青果代理 | ¥10/天起 | Stable, per-GB billing |
| 芝麻代理 | ¥15/天起 | Good quality mobile proxies |

## What proxy to look for

You need **residential IP** (not datacenter). Datacenter IPs are still
blocked by TikTok. Format on the provider's dashboard will be:

```
http://username:password@ip-or-domain:port
```

Copy that exact string into `TIKTOK_PROXY`.
