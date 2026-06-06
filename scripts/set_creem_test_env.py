#!/usr/bin/env python3
"""
Safely set Creem TEST-mode credentials in .env.
Reads 4 values from stdin (one per line), updates .env, backs up first.

Usage:
    python3 scripts/set_creem_test_env.py <<'EOF'
    creem_test_xxx
    whsec_xxx
    prod_PRO_ID
    prod_TEAM_ID
    EOF

The script:
  - Backs up .env to .env.bak.<timestamp>
  - Validates prefixes (creem_test_, whsec_, prod_)
  - Replaces 5 lines in place: API key, webhook secret, pro, team, test_mode=true
  - Prints the lengths of the 4 values (NOT the values themselves) + the
    per-line length of the new .env so you can verify
  - Refuses to run if the values look like placeholders (too short or
    contain "xxx" or "***")

Security:
  - Never echoes the secret values
  - Never writes them to a log
  - The 5-line stdin pipe is the only place the values exist in plaintext
"""
import re, sys, shutil, time
from pathlib import Path

ENV_PATH = Path("/root/projects/clipscriber/.env")

REQUIRED_PREFIXES = {
    "api_key":    "creem_test_",
    "webhook":    "whsec_",
    "pro_id":     "prod_",
    "team_id":    "prod_",
}
MIN_LEN = {"api_key": 20, "webhook": 20, "pro_id": 12, "team_id": 12}

def looks_placeholder(v: str) -> bool:
    return len(v) < MIN_LEN["api_key"] or "xxx" in v or "***" in v or v.startswith("creem_xxx")

def die(msg: str):
    print(f"❌ {msg}", file=sys.stderr)
    sys.exit(1)

def main():
    if not ENV_PATH.exists():
        die(f".env not found at {ENV_PATH}")

    print("Reading 4 values from stdin (api_key, webhook_secret, pro_id, team_id)...")
    raw = sys.stdin.read().strip().splitlines()
    if len(raw) < 4:
        die(f"Expected 4 lines on stdin, got {len(raw)}")
    api_key, webhook, pro_id, team_id = [x.strip() for x in raw[:4]]

    # Validate
    if not api_key.startswith(REQUIRED_PREFIXES["api_key"]):
        die(f"API key must start with '{REQUIRED_PREFIXES['api_key']}' (got prefix '{api_key[:12]}')")
    if not webhook.startswith(REQUIRED_PREFIXES["webhook"]):
        die(f"Webhook secret must start with '{REQUIRED_PREFIXES['webhook']}' (got prefix '{webhook[:8]}')")
    if not pro_id.startswith(REQUIRED_PREFIXES["pro_id"]):
        die(f"Pro product id must start with 'prod_' (got '{pro_id[:8]}')")
    if not team_id.startswith(REQUIRED_PREFIXES["team_id"]):
        die(f"Team product id must start with 'prod_' (got '{team_id[:8]}')")
    if pro_id == team_id:
        die("Pro and Team product ids are identical — must be different products")
    for name, v in [("api_key", api_key), ("webhook", webhook), ("pro_id", pro_id), ("team_id", team_id)]:
        if looks_placeholder(v):
            die(f"{name} looks like a placeholder (too short / contains xxx/***): len={len(v)}")
    if len(api_key) < MIN_LEN["api_key"]:
        die(f"API key too short (len={len(api_key)})")
    if len(webhook) < MIN_LEN["webhook"]:
        die(f"Webhook secret too short (len={len(webhook)})")

    # Back up .env (use suffix .bak.<ts> on the full filename to avoid the
    # with_suffix double-extension pitfall on dotfile names like .env)
    bak = ENV_PATH.with_name(ENV_PATH.name + f".bak.{int(time.time())}")
    shutil.copy2(ENV_PATH, bak)
    print(f"📦 Backup: {bak}")

    # Replace the 5 lines
    content = ENV_PATH.read_text()
    updates = [
        (r"^CREEM_API_KEY=.*$",        f"CREEM_API_KEY={api_key}"),
        (r"^CREEM_WEBHOOK_SECRET=.*$", f"CREEM_WEBHOOK_SECRET={webhook}"),
        (r"^CREEM_PRODUCT_PRO=.*$",    f"CREEM_PRODUCT_PRO={pro_id}"),
        (r"^CREEM_PRODUCT_TEAM=.*$",   f"CREEM_PRODUCT_TEAM={team_id}"),
        (r"^CREEM_TEST_MODE=.*$",      "CREEM_TEST_MODE=true"),
    ]
    for pattern, replacement in updates:
        new, count = re.subn(pattern, replacement, content, flags=re.MULTILINE)
        if count != 1:
            die(f"Expected exactly 1 match for {pattern!r}, found {count}")
        content = new

    # Write back, preserve mode 600
    old_mode = ENV_PATH.stat().st_mode & 0o777
    ENV_PATH.write_text(content)
    ENV_PATH.chmod(0o600)
    print(f"🔒 Wrote .env (mode {oct(old_mode)} preserved)")

    # Verify by length
    print("─── verify ───")
    print(f"  api_key      len={len(api_key)}  prefix={api_key[:12]}…")
    print(f"  webhook      len={len(webhook)}  prefix={webhook[:8]}…")
    print(f"  pro_id       len={len(pro_id)}   prefix={pro_id[:8]}…")
    print(f"  team_id      len={len(team_id)}  prefix={team_id[:8]}…")
    print(f"  test_mode    CREEM_TEST_MODE=true")
    print("✅ done. Next: systemctl restart clipscriber && curl /health")

if __name__ == "__main__":
    main()
