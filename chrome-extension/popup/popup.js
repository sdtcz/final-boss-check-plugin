const form = document.getElementById("scan-form");
const urlInput = document.getElementById("url-input");
const scanBtn = document.getElementById("scan-btn");
const statusEl = document.getElementById("status");
const resultCard = document.getElementById("result-card");
const gradeBadge = document.getElementById("grade-badge");
const scoreText = document.getElementById("score-text");
const countsText = document.getElementById("counts-text");
const issuesList = document.getElementById("issues-list");
const unlockLink = document.getElementById("unlock-link");
const historySection = document.getElementById("history-section");
const historyList = document.getElementById("history-list");

let activeTabId = null;

function setStatus(message, isError = false) {
  if (!message) {
    statusEl.classList.add("hidden");
    statusEl.textContent = "";
    statusEl.classList.remove("error");
    return;
  }
  statusEl.textContent = message;
  statusEl.classList.remove("hidden");
  statusEl.classList.toggle("error", isError);
}

function renderResult(entry) {
  resultCard.classList.remove("hidden");
  const grade = String(entry.grade || "?");
  gradeBadge.textContent = grade;
  gradeBadge.className = "grade-badge";
  if (grade.startsWith("A")) gradeBadge.classList.add("grade-a");
  else if (grade.startsWith("B")) gradeBadge.classList.add("grade-b");
  else if (grade.startsWith("D") || grade.startsWith("F")) gradeBadge.classList.add("grade-f");

  scoreText.textContent = `Score: ${entry.score ?? "--"} / 100`;
  countsText.textContent = `${entry.totalIssues ?? 0} issues • ${entry.secretsCount ?? 0} secrets • ${entry.exposedFilesCount ?? 0} exposed files`;

  issuesList.textContent = "";
  const issues = Array.isArray(entry.topIssues) ? entry.topIssues : [];
  if (issues.length === 0) {
    const li = document.createElement("li");
    li.className = "issue-item";
    li.textContent = "No top issues flagged in the summary.";
    issuesList.appendChild(li);
  } else {
    for (const issue of issues) {
      const li = document.createElement("li");
      li.className = "issue-item";

      const head = document.createElement("div");
      head.className = "issue-head";

      const sev = document.createElement("span");
      const sevKey = String(issue.severity || "medium").toLowerCase();
      sev.className = `sev ${sevKey}`;
      sev.textContent = sevKey;

      const title = document.createElement("span");
      title.className = "issue-title";
      title.textContent = issue.title || "Security finding";

      head.appendChild(sev);
      head.appendChild(title);

      const desc = document.createElement("div");
      desc.className = "issue-desc";
      desc.textContent = issue.description || "";

      li.appendChild(head);
      li.appendChild(desc);
      issuesList.appendChild(li);
    }
  }

  unlockLink.href = entry.resultsUrl || "https://finalbosscheck.com";
}

function renderHistory(history) {
  historyList.textContent = "";
  if (!Array.isArray(history) || history.length === 0) {
    historySection.classList.add("hidden");
    return;
  }
  historySection.classList.remove("hidden");
  for (const item of history.slice(0, 5)) {
    const li = document.createElement("li");
    li.className = "history-item";
    const a = document.createElement("a");
    a.href = item.resultsUrl || "https://finalbosscheck.com";
    a.target = "_blank";
    a.rel = "noopener noreferrer";

    const urlSpan = document.createElement("span");
    urlSpan.className = "history-url";
    urlSpan.textContent = item.url;

    const gradeSpan = document.createElement("span");
    gradeSpan.className = "history-grade";
    gradeSpan.textContent = `${item.grade} (${item.score})`;

    a.appendChild(urlSpan);
    a.appendChild(gradeSpan);
    li.appendChild(a);
    historyList.appendChild(li);
  }
}

async function loadHistory() {
  try {
    const res = await chrome.runtime.sendMessage({ type: "GET_HISTORY" });
    if (res?.ok) {
      renderHistory(res.history);
    }
  } catch (err) {
    console.error("Failed to load history:", err);
  }
}

async function init() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) activeTabId = tab.id;
    if (tab?.url && /^https?:\/\//i.test(tab.url)) {
      urlInput.value = tab.url;
    }
  } catch (err) {
    console.error("Could not read active tab:", err);
  }
  await loadHistory();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const targetUrl = urlInput.value.trim();
  if (!targetUrl) return;

  scanBtn.disabled = true;
  scanBtn.textContent = "Scanning...";
  setStatus("Running Final Boss Check security scan...");

  try {
    const res = await chrome.runtime.sendMessage({
      type: "RUN_SCAN",
      url: targetUrl,
      tabId: activeTabId,
    });
    if (!res?.ok) {
      throw new Error(res?.error || "Scan failed");
    }
    setStatus("");
    renderResult(res.entry);
    await loadHistory();
  } catch (err) {
    setStatus(err instanceof Error ? err.message : "Scan failed", true);
  } finally {
    scanBtn.disabled = false;
    scanBtn.textContent = "Scan Current Page";
  }
});

void init();
