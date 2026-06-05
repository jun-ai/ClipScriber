# ClipScriber

Turn any TikTok, Instagram Reel, or YouTube video into text instantly.
Free online transcription tool — paste a link or upload a file, get text.
Sign in with Google to upgrade to Pro/Team for unlimited transcriptions.

## Stack

- **Frontend (Worker)**: Cloudflare Worker renders SEO pages on `clipscriber.com` (10 pages)
- **Backend (Flask)**: Local Python on the VPS — `yt-dlp` + `faster-whisper` (small, CPU int8) + SQLite
- **Tunnel**: Named `cloudflared` tunnel → `api.clipscriber.com`
- **Auth**: Google OAuth (browser → Google → callback → signed cookie)
- **Payments**: PayPal Orders v2 API (redirect-based, no JS SDK)
- **Deploy Worker**: `npx wrangler deploy`

## Architecture

```
clipscriber.com (Worker)            api.clipscriber.com (tunnel → Flask)
  ├─ /, /pricing, /transcribe-*      ├─ /api/auth/login, /callback, /me, /logout
  ├─ /sitemap.xml                     ├─ /api/usage         (tier-aware)
  └─ /robots.txt                      ├─ /api/transcribe-async  (tier-aware)
                                      ├─ /api/paypal/create-order
  Browser JS  ─────────────────────▶  ├─ /api/paypal/capture-order
   (fetch directly, not via Worker)   └─ /api/jobs/<id>, /api/jobs/<id>/download/{txt,srt}
```

The browser talks to the Worker for HTML and to Flask directly for JSON
APIs. The Worker is purely a page renderer — no auth state, no API
proxying. This keeps the architecture flat and lets long transcribes
bypass the CF 100s edge limit (only the tunnel + Flask are involved).

## Project Structure

```
src/
  worker.js     — Worker entry — routes requests
  pages.js      — Per-page SEO config (10 pages)
  render.js     — HTML template + renderPage/renderSitemap/renderRobots

backend/
  app.py        — Flask: transcribe endpoints, health, usage, auth, paypal
  auth.py       — Google OAuth + HMAC-signed session cookie
  paypal.py     — PayPal Orders v2 create/capture
  db.py         — SQLite users + orders

public/index.html       — Source HTML (legacy; new content in src/)
data/                   — SQLite DB file (gitignored)
wrangler.toml           — CF Worker config
```

## Local Development

### 1. Install deps

```bash
cd ~/projects/clipscriber
python3 -m venv venv
source venv/bin/activate
pip install flask flask-cors faster-whisper yt-dlp
```

### 2. Start Flask (dev mode with dev auth)

```bash
export PATH="/root/.deno/bin:$PATH"   # required for yt-dlp
python /tmp/run_clipscriber.py        # wraps with DEV_AUTH=true + SITE_URL=localhost
```

Or to set env vars manually:

```bash
export PATH="/root/.deno/bin:$PATH"
export DEV_AUTH=true                  # enables /api/auth/dev-login (skip Google)
export SITE_URL=http://localhost:8787 # cookie scope
python backend/app.py
```

### 3. Start the Worker (separate terminal)

```bash
cd ~/projects/clipscriber
npx wrangler dev
```

Or just `npx wrangler deploy` to push to production.

### 4. Verify

```bash
# Health
curl http://localhost:8787/health
# Should show google_configured: false, dev_auth_enabled: true (in dev)

# Dev login (no Google required)
curl -c /tmp/c.txt "http://localhost:8787/api/auth/dev-login?google_id=test&tier=pro"
curl -b /tmp/c.txt http://localhost:8787/api/auth/me
# Should return {"user": {...tier: "pro"}}

# Usage
curl -b /tmp/c.txt http://localhost:8787/api/usage
# Should show {"tier": "pro", "limit": "unlimited", ...}
```

## Production Setup

### 1. Google OAuth

1. Go to https://console.cloud.google.com/apis/credentials
2. Create OAuth 2.0 Client ID (Web application)
3. Authorized redirect URIs:
   - `http://localhost:8787/api/auth/callback` (local dev)
   - `https://api.clipscriber.com/api/auth/callback` (production)
4. Copy Client ID and Client Secret

### 2. PayPal

1. Go to https://developer.paypal.com/dashboard/applications
2. Create a REST app (use Sandbox first for testing)
3. Copy Client ID and Secret
4. Sandbox base URL: `https://api-m.sandbox.paypal.com`
5. Live base URL: `https://api-m.paypal.com`

### 3. Environment variables

Set these on the production server before starting Flask:

```bash
export GOOGLE_CLIENT_ID="..."
export GOOGLE_CLIENT_SECRET=***export FLASK_SECRET_KEY="$(openssl rand -hex 32)"
export PAYPAL_CLIENT_ID="..."
export PAYPAL_SECRET=***export PAYPAL_BASE_URL="https://api-m.paypal.com"   # or sandbox
export SITE_URL="https://clipscriber.com"
# DO NOT set DEV_AUTH in production
```

### 4. Start Flask (production)

```bash
cd ~/projects/clipscriber
source venv/bin/activate
export PATH="/root/.deno/bin:$PATH"
python backend/app.py
```

(For a more permanent setup, add the exports to a systemd unit or a
`.env` file loaded by your process manager.)

## Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `clipscriber.com/*` | – | SEO page render |
| GET | `clipscriber.com/sitemap.xml` | – | 10 URLs |
| GET | `api.clipscriber.com/health` | – | liveness + config flags |
| GET | `api.clipscriber.com/api/usage` | optional | current usage (tier-aware) |
| GET | `api.clipscriber.com/api/auth/login` | – | 302 to Google |
| GET | `api.clipscriber.com/api/auth/callback` | – | OAuth callback, sets session |
| GET | `api.clipscriber.com/api/auth/me` | session | current user (or null) |
| POST | `api.clipscriber.com/api/auth/logout` | – | clears session |
| GET | `api.clipscriber.com/api/auth/dev-login` | DEV only | bypass Google (local dev) |
| POST | `api.clipscriber.com/api/paypal/create-order` | required | `{planId}` → `{orderId, approveUrl}` |
| POST | `api.clipscriber.com/api/paypal/capture-order` | required | `{orderId}` → upgrades user tier |
| GET | `api.clipscriber.com/api/paypal/orders` | required | user order history |
| POST | `api.clipscriber.com/api/transcribe-async` | optional | kick async job (tier-aware) |

## Usage Limits

| User | Daily limit |
|---|---|
| Anonymous (no session) | 2/day by IP |
| Logged-in free | 2/day by user_id |
| Pro ($8/mo) | unlimited |
| Team ($20/mo) | unlimited |

All counters reset at **UTC midnight**. Anonymous and logged-in
counters are separate — a user who hasn't logged in has 2/day by IP,
then on login gets a fresh 2/day by user_id.

The session cookie is `cs_session`, signed with HMAC-SHA256 using
`FLASK_SECRET_KEY`. Domain is `.clipscriber.com` in production so it's
shared between the Worker frontend and the Flask backend. Local dev
uses no domain.

## PayPal Flow

1. User on `/pricing` clicks "Buy with PayPal"
2. Frontend calls `POST /api/paypal/create-order` with `{planId: "pro"}`
3. Flask creates a PayPal order via Orders v2 API, stores pending record in DB
4. Returns `{orderId, approveUrl}` — frontend redirects browser to `approveUrl`
5. User approves on PayPal
6. PayPal redirects browser to `https://clipscriber.com/?paypal=success&token=<orderId>`
7. Frontend calls `POST /api/paypal/capture-order` with the orderId
8. Flask captures via PayPal API, sets `user.tier = "pro"`, marks order completed
9. UI updates to show ⚡ Pro badge

**No webhook** for MVP — capture-on-return covers the happy path. Add
webhook later for cases where the user closes the browser before
returning.

## Pitfalls

- **CSRF on PayPal return** — the `token` in the return URL is the
  PayPal order ID, not user-controlled. The capture endpoint verifies
  the order belongs to the calling user (403 otherwise). Safe to call
  with `credentials: 'include'`.
- **CORS with credentials** — the Flask app sets
  `Access-Control-Allow-Credentials: true` and explicit
  `Access-Control-Allow-Origin` (NOT `*`). Browsers reject credentialed
  CORS with wildcard origin.
- **Cookie domain in dev** — for local testing, the `SITE_URL` env var
  must contain `localhost` or `127.0.0.1` for the cookie to be
  host-scoped (no `Domain` attribute). Production sets `Domain=.clipscriber.com`
  for cross-subdomain sharing.
- **HMAC secret rotation** — changing `FLASK_SECRET_KEY` invalidates all
  existing sessions (users get logged out). OK to do; just expect it.
- **PayPal sandbox vs live** — `PAYPAL_BASE_URL` controls this. Use
  sandbox first; orders there are fake but the full flow works.
- **In-memory `USAGE` dict** — Flask restart wipes free-tier counters.
  Paid tiers survive (in SQLite). Acceptable for MVP.
- **No 2FA on Google** — the OAuth flow uses default `prompt=select_account`.
  Users with compromised Google accounts can hijack any ClipScriber
  account. Acceptable risk for MVP; document in terms.
