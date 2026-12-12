# Final Boss Check — Cursor / Grok Bot Plugin & Chrome Extension

Run live **[Final Boss Check](https://finalbosscheck.com)** security scans on deployed web apps directly from **Cursor**, **Grok Bot**, or **Google Chrome**.

Inspect TLS, security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), exposed files, and leaked secrets—then open the full interactive report and fix prompts on `finalbosscheck.com` ($19 one-time unlock via Stripe).

## What's Inside

### 1. Cursor & Grok Bot Plugin (repo root)
- **Manifest:** `.cursor-plugin/plugin.json`
- **Zero-dependency MCP server:** `mcp.json` + `mcp/server.mjs` (requires Node 18+, no `npm install` needed)
  - `scan_url` — scans any public HTTP/HTTPS URL via `POST https://finalbosscheck.com/api/scan` and returns grade, score, top findings, and the direct full-report/unlock link.
  - `compare_scans` — scans a baseline URL and candidate/preview URL side by side and reports score and issue deltas.
- **Skill:** `skills/launch-security-check/SKILL.md`
- **Rule:** `rules/pre-launch-security.mdc` (applies to `next.config.*`, `vercel.json`, `netlify.toml`, `middleware.*`)
- **Command:** `commands/final-boss-check.md` (`/final-boss-check`)

#### Local install in Cursor
Clone or copy this repository into `~/.cursor/plugins/local/final-boss-check/`:

```bash
git clone https://github.com/sdtcz/final-boss-check-plugin.git ~/.cursor/plugins/local/final-boss-check
```

### 2. Chrome Extension (`chrome-extension/`)
Manifest V3 extension with minimal permissions (`tabs`, `storage`, `contextMenus`, and `host_permissions` scoped only to `https://finalbosscheck.com/*`):
- One-click scan of the active browser tab (or any URL you paste)
- Instant A–F grade badge, score, and top issues
- Right-click context menu: **Scan this page with Final Boss Check**
- Local history of your 10 most recent scans
- Direct **"Unlock Full Report & Fixes ($19)"** link to `finalbosscheck.com/results?token=...`

#### Load unpacked in Chrome
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select the `chrome-extension/` folder.

#### Package for the Chrome Web Store
```bash
./scripts/package-extension.sh
```
This creates `release/final-boss-check-chrome-extension.zip` (excluding `CHROMEWEBSTORE.md` and `store-assets/`). Copy-paste store metadata and permissions justifications from `chrome-extension/CHROMEWEBSTORE.md` and upload `chrome-extension/store-assets/screenshot-1280x800.png`.

## Running Tests

```bash
node test/test.mjs
```

## License

MIT — S.O TECHNOLOGY LLC
