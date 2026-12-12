#!/usr/bin/env node
/**
 * Final Boss Check MCP Server (stdio, JSON-RPC 2.0, zero external dependencies).
 * Calls the live Final Boss Check scan API and returns grades, top findings,
 * and direct full-report unlock URLs.
 */

const BASE_URL = (process.env.FBC_BASE_URL || "https://finalbosscheck.com").replace(/\/+$/, "");
const SERVER_INFO = {
  name: "final-boss-check",
  version: "1.0.0",
};
const PROTOCOL_VERSION = "2024-11-05";

const TOOLS = [
  {
    name: "scan_url",
    description:
      "Run a live Final Boss Check security scan on a public web app URL. Returns the A-F grade, score, TLS and security header status, exposed file/secret counts, top issues, and the direct link to unlock the full report and fix prompts on finalbosscheck.com.",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "Public HTTP or HTTPS URL to scan, e.g. https://myapp.vercel.app",
        },
      },
      required: ["url"],
      additionalProperties: false,
    },
  },
  {
    name: "compare_scans",
    description:
      "Scan two public URLs (such as a staging/preview deployment and production) with Final Boss Check and compare their security grades, scores, and issue counts side by side.",
    inputSchema: {
      type: "object",
      properties: {
        baseline_url: {
          type: "string",
          description: "Baseline URL (for example, current production).",
        },
        candidate_url: {
          type: "string",
          description: "Candidate URL (for example, a new preview or staging deploy).",
        },
      },
      required: ["baseline_url", "candidate_url"],
      additionalProperties: false,
    },
  },
];

function normalizeUrl(raw) {
  if (typeof raw !== "string" || !raw.trim()) {
    throw new Error("A non-empty URL string is required.");
  }
  let candidate = raw.trim();
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  const parsed = new URL(candidate);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs can be scanned.");
  }
  return parsed.toString();
}

async function runScan(rawUrl) {
  const url = normalizeUrl(rawUrl);
  const res = await fetch(`${BASE_URL}/api/scan`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "final-boss-check-mcp/1.0.0",
    },
    body: JSON.stringify({ url }),
  });

  const bodyText = await res.text();
  let data;
  try {
    data = JSON.parse(bodyText);
  } catch {
    throw new Error(`Unexpected non-JSON response (${res.status}) from Final Boss Check.`);
  }

  if (!res.ok) {
    throw new Error(data.error || `Final Boss Check scan failed with HTTP ${res.status}.`);
  }

  const summary = data.summary || {};
  const token = typeof data.token === "string" ? data.token : "";
  const resultsUrl = token
    ? `${BASE_URL}/results?token=${encodeURIComponent(token)}`
    : `${BASE_URL}`;

  return {
    url: summary.url || url,
    grade: summary.grade ?? "N/A",
    score: summary.score ?? null,
    healthPercentage: summary.healthPercentage ?? null,
    totalIssues: summary.totalIssues ?? 0,
    secretsCount: summary.secretsCount ?? 0,
    exposedFilesCount: summary.exposedFilesCount ?? 0,
    tls: summary.tls || null,
    headers: summary.headers || null,
    topIssues: Array.isArray(summary.topIssues) ? summary.topIssues : [],
    scannedAt: summary.scannedAt || null,
    scanDurationMs: summary.scanDurationMs ?? null,
    resultsUrl,
  };
}

function formatScanMarkdown(scan) {
  const lines = [
    `# Final Boss Check: ${scan.url}`,
    "",
    `- **Grade:** ${scan.grade} (${scan.score ?? "N/A"}/100)`,
    `- **Total issues:** ${scan.totalIssues}`,
    `- **Secrets detected:** ${scan.secretsCount}`,
    `- **Exposed files:** ${scan.exposedFilesCount}`,
  ];

  if (scan.tls) {
    lines.push(
      `- **TLS:** HTTPS=${Boolean(scan.tls.https)}, redirectsToHttps=${Boolean(scan.tls.redirectsToHttps)}`
    );
  }

  if (scan.topIssues.length > 0) {
    lines.push("", "## Top Issues");
    for (const issue of scan.topIssues) {
      const sev = String(issue.severity || "info").toUpperCase();
      lines.push(`- **[${sev}] ${issue.title}**: ${issue.description}`);
    }
  } else {
    lines.push("", "No top issues reported in the free summary.");
  }

  lines.push(
    "",
    `## Full Report & Fix Prompts`,
    `Open the full report (and unlock all findings + copy-paste fixes for $19): ${scan.resultsUrl}`
  );
  return lines.join("\n");
}

async function handleToolCall(name, args) {
  if (name === "scan_url") {
    const scan = await runScan(args?.url);
    return {
      content: [
        {
          type: "text",
          text: formatScanMarkdown(scan),
        },
      ],
      structuredContent: scan,
    };
  }

  if (name === "compare_scans") {
    const [baseline, candidate] = await Promise.all([
      runScan(args?.baseline_url),
      runScan(args?.candidate_url),
    ]);
    const scoreDelta =
      typeof candidate.score === "number" && typeof baseline.score === "number"
        ? candidate.score - baseline.score
        : null;
    const issueDelta = candidate.totalIssues - baseline.totalIssues;
    const deltaSign = scoreDelta !== null && scoreDelta > 0 ? `+${scoreDelta}` : `${scoreDelta}`;
    const issueSign = issueDelta > 0 ? `+${issueDelta}` : `${issueDelta}`;

    const text = [
      `# Final Boss Check Comparison`,
      "",
      `| Target | Grade | Score | Issues | Secrets | Exposed Files |`,
      `| --- | --- | --- | --- | --- | --- |`,
      `| Baseline (${baseline.url}) | ${baseline.grade} | ${baseline.score}/100 | ${baseline.totalIssues} | ${baseline.secretsCount} | ${baseline.exposedFilesCount} |`,
      `| Candidate (${candidate.url}) | ${candidate.grade} | ${candidate.score}/100 | ${candidate.totalIssues} | ${candidate.secretsCount} | ${candidate.exposedFilesCount} |`,
      "",
      `- **Score change:** ${scoreDelta === null ? "N/A" : deltaSign}`,
      `- **Issue count change:** ${issueSign}`,
      `- **Baseline full report:** ${baseline.resultsUrl}`,
      `- **Candidate full report:** ${candidate.resultsUrl}`,
    ].join("\n");

    return {
      content: [{ type: "text", text }],
      structuredContent: {
        baseline,
        candidate,
        scoreDelta,
        issueDelta,
      },
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

function sendMessage(obj) {
  const payload = JSON.stringify(obj);
  process.stdout.write(`${payload}\n`);
}

function sendError(id, code, message) {
  sendMessage({
    jsonrpc: "2.0",
    id: id ?? null,
    error: { code, message },
  });
}

async function handleRequest(msg) {
  const { id, method, params } = msg;

  // Notifications have no id and expect no response.
  if (id === undefined && method && method.startsWith("notifications/")) {
    return;
  }

  try {
    if (method === "initialize") {
      sendMessage({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {
            tools: {},
          },
          serverInfo: SERVER_INFO,
        },
      });
      return;
    }

    if (method === "ping") {
      sendMessage({ jsonrpc: "2.0", id, result: {} });
      return;
    }

    if (method === "tools/list") {
      sendMessage({
        jsonrpc: "2.0",
        id,
        result: { tools: TOOLS },
      });
      return;
    }

    if (method === "tools/call") {
      const result = await handleToolCall(params?.name, params?.arguments || {});
      sendMessage({
        jsonrpc: "2.0",
        id,
        result,
      });
      return;
    }

    if (id !== undefined) {
      sendError(id, -32601, `Method not found: ${method}`);
    }
  } catch (err) {
    if (id !== undefined) {
      if (method === "tools/call") {
        sendMessage({
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [
              {
                type: "text",
                text: `Error: ${err instanceof Error ? err.message : String(err)}`,
              },
            ],
          },
        });
      } else {
        sendError(id, -32603, err instanceof Error ? err.message : String(err));
      }
    }
  }
}

let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let idx;
  while ((idx = buffer.indexOf("\n")) !== -1) {
    const line = buffer.slice(0, idx).trim();
    buffer = buffer.slice(idx + 1);
    if (!line) continue;
    try {
      const msg = JSON.parse(line);
      void handleRequest(msg);
    } catch {
      sendError(null, -32700, "Parse error");
    }
  }
});
