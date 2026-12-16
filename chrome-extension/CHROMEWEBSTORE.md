# Chrome Web Store Listing — Final Boss Check: Security Scanner for Vibe-Coded Apps

> Last Updated: 2026-12-16

## Store Listing

**Extension Name** [REQUIRED]
Final Boss Check: Security Scanner for Vibe-Coded Apps

**Short Description** [REQUIRED]
Scan your Lovable, Bolt, Cursor or v0 app before launch. Catch leaked API keys, exposed .env files and missing headers.

**Detailed Description** [REQUIRED]
Final Boss Check scans any live web app URL in one click so founders and developers can catch security gaps before launching.

Key features:
Check the active browser tab or paste any public HTTP/HTTPS URL
Inspect TLS configuration, Content-Security-Policy, HSTS, clickjacking headers, exposed files, and leaked secrets
View an instant A-F security grade, score out of 100, and top issues right in the popup
Right-click any page to scan it directly from the browser context menu
Keep a local history of your 10 most recent scans inside your browser
Open the full interactive report on finalbosscheck.com to unlock complete remediation steps and fix prompts ($19 one-time per report)

How to use it:
1. Open any live web app or preview deployment in Chrome.
2. Click the Final Boss Check icon in your toolbar.
3. Click "Scan Current Page" to see your grade, score, and top issues.
4. Click "Unlock Full Report & Fixes" to open the complete report on finalbosscheck.com.

Privacy and permissions:
This extension only reads the active tab's URL when you click the toolbar icon or choose the context menu action. It never injects scripts into pages, never reads page DOM content or form inputs, and only sends the URL you choose to scan to finalbosscheck.com.

Support:
Visit https://finalbosscheck.com or open an issue at https://github.com/sdtcz/final-boss-check-plugin.

**Category** [REQUIRED]
Developer Tools

**Single Purpose** [REQUIRED]
Scans a user-selected web page URL with Final Boss Check and displays its live security grade and top security findings.

**Primary Language** [REQUIRED]
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `icons/icon-128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 | ✅ Ready | `store-assets/screenshot-1280x800.png` |
| Screenshot 2 [RECOMMENDED] | 1280×800 | ⬜ Optional | — |
| Small Promo Tile [RECOMMENDED] | 440×280 | ⬜ Optional | — |

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `tabs` | permissions | Used to read the active tab's URL when the user opens the popup or clicks the context menu item so they can scan the current page without manually typing the URL, and to open the full scan report in a new tab. |
| `storage` | permissions | Used solely with `chrome.storage.local` to store the user's 10 most recent scan summaries locally in the browser for quick access. |
| `contextMenus` | permissions | Used to add a "Scan this page with Final Boss Check" right-click option on web pages. |
| `https://finalbosscheck.com/*` | host_permissions | Required to send the user-initiated `POST /api/scan` request to Final Boss Check's API and receive the JSON scan summary. |

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** Yes (only the URL explicitly submitted by the user for scanning)

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Personally identifiable info | No | No | N/A | No |
| Health info | No | No | N/A | No |
| Financial info | No | No | N/A | No |
| Authentication info | No | No | N/A | No |
| Personal communications | No | No | N/A | No |
| Location | No | No | N/A | No |
| Web history | No | No | N/A | No |
| User activity | No | No | N/A | No |
| Website content | Only the URL the user chooses to scan | Yes (sent to `https://finalbosscheck.com/api/scan`) | Perform the user-requested security scan | No |

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
https://finalbosscheck.com/privacy

## Distribution

**Visibility**: Public
**Regions**: All regions
**Pricing**: Free (freemium — full remediation reports unlocked on finalbosscheck.com via Stripe)

## Developer Info

**Publisher Name** [REQUIRED]
S.O TECHNOLOGY LLC

**Contact Email** [REQUIRED]
Use your Chrome Web Store developer contact email (for example, your support address for finalbosscheck.com).

**Support URL / Email** [RECOMMENDED]
https://github.com/sdtcz/final-boss-check-plugin/issues

**Homepage URL** [RECOMMENDED]
https://finalbosscheck.com

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.0.1 | 2026-12-16 | Store listing title and summary updated with search keywords (vibe-coded apps, Lovable, Bolt, Cursor, v0, leaked API keys, exposed .env files). No functional changes. | Pending upload |
| 1.0.0 | 2026-12-11 | Initial release: one-click tab scan, custom URL input, grade badge, recent scan history, context menu trigger, and direct full-report link. | Draft |
