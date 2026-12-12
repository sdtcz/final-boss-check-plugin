---
name: launch-security-check
description: Run a live Final Boss Check security scan on a deployed or preview URL before launch, summarize the grade and top findings by severity, and provide the full report link.
---

# Launch Security Check (Final Boss Check)

Use this skill whenever the user wants to check a deployed web app, preview URL, or production site for launch-readiness security gaps (missing headers, TLS issues, exposed files, or leaked secrets).

## Workflow

1. Confirm the public URL to scan (for example, a Vercel preview or production URL).
2. Call the `final-boss-check` MCP tool `scan_url` with `{ "url": "<target-url>" }`.
   - If the user wants to compare a preview/staging URL against production, call `compare_scans` with `baseline_url` and `candidate_url`.
3. Present the results concisely:
   - Lead with the **grade**, **score (/100)**, **total issues**, and whether any **secrets** or **exposed files** were found.
   - List the top findings ordered by severity (`high`, `medium`, `low`).
   - Offer concrete code fixes for the top issues (such as adding `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, or `X-Content-Type-Options` in `next.config.*` or `vercel.json`).
   - Include the direct `resultsUrl` so the user can view the full report or unlock the complete remediation breakdown ($19) on [finalbosscheck.com](https://finalbosscheck.com).
