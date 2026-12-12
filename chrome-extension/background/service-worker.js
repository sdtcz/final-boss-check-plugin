const API_URL = "https://finalbosscheck.com/api/scan";
const RESULTS_BASE = "https://finalbosscheck.com/results";
const CONTEXT_MENU_ID = "fbc-scan-current-page";
const MAX_HISTORY = 10;

async function setupContextMenu() {
  try {
    await chrome.contextMenus.removeAll();
    chrome.contextMenus.create({
      id: CONTEXT_MENU_ID,
      title: "Scan this page with Final Boss Check",
      contexts: ["page"],
    });
  } catch (err) {
    console.error("Failed to create context menu:", err);
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await setupContextMenu();
});

async function saveHistoryEntry(entry) {
  const { scanHistory = [] } = await chrome.storage.local.get("scanHistory");
  const filtered = scanHistory.filter((item) => item.url !== entry.url);
  const updated = [entry, ...filtered].slice(0, MAX_HISTORY);
  await chrome.storage.local.set({ scanHistory: updated });
}

function badgeColorForGrade(grade) {
  const g = String(grade || "").toUpperCase();
  if (g === "A" || g === "A+") return "#00cc6a";
  if (g === "B") return "#38bdf8";
  if (g === "C") return "#f59e0b";
  return "#ff3366";
}

async function runScan(targetUrl) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: targetUrl }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Scan failed (${res.status})`);
  }

  const summary = data.summary || {};
  const token = typeof data.token === "string" ? data.token : "";
  const resultsUrl = token
    ? `${RESULTS_BASE}?token=${encodeURIComponent(token)}`
    : "https://finalbosscheck.com";

  const entry = {
    url: summary.url || targetUrl,
    grade: summary.grade ?? "?",
    score: summary.score ?? 0,
    totalIssues: summary.totalIssues ?? 0,
    secretsCount: summary.secretsCount ?? 0,
    exposedFilesCount: summary.exposedFilesCount ?? 0,
    topIssues: Array.isArray(summary.topIssues) ? summary.topIssues : [],
    scannedAt: summary.scannedAt || new Date().toISOString(),
    resultsUrl,
  };

  await saveHistoryEntry(entry);
  return entry;
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== CONTEXT_MENU_ID) return;
  const pageUrl = tab?.url || info.pageUrl;
  if (!pageUrl || !/^https?:\/\//i.test(pageUrl)) {
    await chrome.action.setBadgeText({ text: "ERR", tabId: tab?.id });
    await chrome.action.setBadgeBackgroundColor({ color: "#ff3366", tabId: tab?.id });
    return;
  }

  try {
    await chrome.action.setBadgeText({ text: "...", tabId: tab?.id });
    await chrome.action.setBadgeBackgroundColor({ color: "#334155", tabId: tab?.id });
    const entry = await runScan(pageUrl);
    await chrome.action.setBadgeText({ text: String(entry.grade), tabId: tab?.id });
    await chrome.action.setBadgeBackgroundColor({
      color: badgeColorForGrade(entry.grade),
      tabId: tab?.id,
    });
    await chrome.tabs.create({ url: entry.resultsUrl });
  } catch (err) {
    console.error("Context menu scan failed:", err);
    await chrome.action.setBadgeText({ text: "ERR", tabId: tab?.id });
    await chrome.action.setBadgeBackgroundColor({ color: "#ff3366", tabId: tab?.id });
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "RUN_SCAN") {
    (async () => {
      try {
        const entry = await runScan(message.url);
        if (typeof message.tabId === "number") {
          await chrome.action.setBadgeText({ text: String(entry.grade), tabId: message.tabId });
          await chrome.action.setBadgeBackgroundColor({
            color: badgeColorForGrade(entry.grade),
            tabId: message.tabId,
          });
        }
        sendResponse({ ok: true, entry });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : "Scan failed",
        });
      }
    })();
    return true;
  }

  if (message?.type === "GET_HISTORY") {
    (async () => {
      try {
        const { scanHistory = [] } = await chrome.storage.local.get("scanHistory");
        sendResponse({ ok: true, history: scanHistory });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : "Could not load history",
        });
      }
    })();
    return true;
  }

  return false;
});
