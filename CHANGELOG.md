# Changelog

## 1.0.1 — 2026-12-16
- Chrome Extension: updated the manifest name (Chrome Web Store listing title) to "Final Boss Check: Security Scanner for Vibe-Coded Apps" and the manifest description (store summary) to "Scan your Lovable, Bolt, Cursor or v0 app before launch. Catch leaked API keys, exposed .env files and missing headers." to improve store search ranking. No functional changes. The Cursor & Grok Bot plugin stays at 1.0.0.

## 1.0.0 — 2026-12-11
- Initial release of the Final Boss Check Cursor & Grok Bot plugin (`.cursor-plugin/plugin.json`, zero-dependency MCP server with `scan_url` and `compare_scans`, `launch-security-check` skill, pre-launch rule, and `/final-boss-check` command).
- Initial release of the Final Boss Check Manifest V3 Chrome Extension (`chrome-extension/`) with one-click live page scanning, recent scan history, context menu trigger, and Chrome Web Store listing kit (`CHROMEWEBSTORE.md`).
