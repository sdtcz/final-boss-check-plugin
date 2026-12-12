import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), "utf8"));
}

function readPngSize(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.equal(buf.toString("ascii", 1, 4), "PNG", `${filePath} must be PNG`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function checkFrontmatter(relPath, requiredKeys) {
  const text = fs.readFileSync(path.join(ROOT, relPath), "utf8");
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  assert.ok(match, `${relPath} must start with YAML frontmatter`);
  for (const key of requiredKeys) {
    assert.ok(
      new RegExp(`^${key}:`, "m").test(match[1]),
      `${relPath} frontmatter missing '${key}'`
    );
  }
}

async function testCursorPluginManifest() {
  const plugin = readJson(".cursor-plugin/plugin.json");
  assert.match(plugin.name, /^[a-z0-9][a-z0-9-]*[a-z0-9]$/, "name must be lowercase kebab-case");
  assert.ok(plugin.version, "version required");
  assert.ok(plugin.description, "description required");
  assert.ok(plugin.license, "license required");
  assert.ok(plugin.logo && !path.isAbsolute(plugin.logo) && !plugin.logo.includes(".."));
  assert.ok(fs.existsSync(path.join(ROOT, plugin.logo)), "logo file must exist");

  const mcp = readJson("mcp.json");
  assert.ok(mcp.mcpServers?.["final-boss-check"], "mcpServers.final-boss-check required");
  assert.ok(fs.existsSync(path.join(ROOT, "mcp/server.mjs")), "mcp/server.mjs must exist");

  checkFrontmatter("skills/launch-security-check/SKILL.md", ["name", "description"]);
  checkFrontmatter("rules/pre-launch-security.mdc", ["description", "alwaysApply"]);
  checkFrontmatter("commands/final-boss-check.md", ["name", "description"]);
  console.log("PASS: Cursor plugin manifest and component metadata");
}

async function testMcpServerLive() {
  const child = spawn(process.execPath, [path.join(ROOT, "mcp/server.mjs")], {
    stdio: ["pipe", "pipe", "pipe"],
  });

  const responses = new Map();
  let buf = "";
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    buf += chunk;
    let idx;
    while ((idx = buf.indexOf("\n")) !== -1) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      if (msg.id !== undefined) {
        const resolver = responses.get(msg.id);
        if (resolver) {
          responses.delete(msg.id);
          resolver(msg);
        }
      }
    }
  });

  function sendRpc(id, method, params = {}) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timeout waiting for ${method}`)), 15000);
      responses.set(id, (msg) => {
        clearTimeout(timer);
        resolve(msg);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  }

  try {
    const init = await sendRpc(1, "initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "test", version: "1.0.0" },
    });
    assert.equal(init.result?.serverInfo?.name, "final-boss-check");

    const list = await sendRpc(2, "tools/list");
    const names = list.result?.tools?.map((t) => t.name) || [];
    assert.deepEqual(names, ["scan_url", "compare_scans"]);

    const call = await sendRpc(3, "tools/call", {
      name: "scan_url",
      arguments: { url: "https://example.com" },
    });
    assert.ok(!call.result?.isError, "scan_url should succeed");
    const sc = call.result?.structuredContent;
    assert.ok(sc?.grade, "grade present");
    assert.equal(typeof sc?.score, "number", "score is number");
    assert.match(sc?.resultsUrl || "", /^https:\/\/finalbosscheck\.com\/results\?token=/);
    console.log(`PASS: Live MCP scan_url -> grade ${sc.grade} (${sc.score}/100), ${sc.totalIssues} issues`);
  } finally {
    child.kill();
  }
}

async function testChromeExtension() {
  const extDir = path.join(ROOT, "chrome-extension");
  const manifest = readJson("chrome-extension/manifest.json");
  assert.equal(manifest.manifest_version, 3, "Must be Manifest V3");
  assert.ok(manifest.action?.default_popup, "action.default_popup required");
  assert.ok(manifest.background?.service_worker, "background.service_worker required");
  assert.ok(manifest.permissions.includes("tabs"), "tabs permission required for tab.url");
  assert.ok(!manifest.host_permissions.includes("<all_urls>"), "host_permissions must stay scoped");

  for (const [sizeStr, relIcon] of Object.entries(manifest.icons)) {
    const expected = Number(sizeStr);
    const dim = readPngSize(path.join(extDir, relIcon));
    assert.equal(dim.width, expected, `${relIcon} width`);
    assert.equal(dim.height, expected, `${relIcon} height`);
  }

  const popupHtml = fs.readFileSync(path.join(extDir, "popup/popup.html"), "utf8");
  assert.ok(!/<script(?![^>]*src=)/i.test(popupHtml), "No inline scripts allowed");
  assert.ok(!/\son[a-z]+\s*=/i.test(popupHtml), "No inline event handlers allowed");

  execFileSync(process.execPath, ["--check", path.join(extDir, "popup/popup.js")]);
  execFileSync(process.execPath, ["--check", path.join(extDir, "background/service-worker.js")]);

  const shotDim = readPngSize(path.join(extDir, "store-assets/screenshot-1280x800.png"));
  assert.deepEqual(shotDim, { width: 1280, height: 800 });

  execFileSync("bash", [path.join(ROOT, "scripts/package-extension.sh")], { stdio: "pipe" });
  const zipPath = path.join(ROOT, "release/final-boss-check-chrome-extension.zip");
  assert.ok(fs.existsSync(zipPath), "Packaged zip must exist");

  const zipListing = execFileSync("python3", [
    "-c",
    `import zipfile, sys; print("\\n".join(zipfile.ZipFile(sys.argv[1]).namelist()))`,
    zipPath,
  ]).toString("utf8");
  assert.ok(zipListing.includes("manifest.json"));
  assert.ok(zipListing.includes("popup/popup.html"));
  assert.ok(zipListing.includes("background/service-worker.js"));
  assert.ok(!zipListing.includes("CHROMEWEBSTORE.md"), "ZIP must exclude CHROMEWEBSTORE.md");
  assert.ok(!zipListing.includes("store-assets/"), "ZIP must exclude store-assets");
  console.log("PASS: Chrome Extension MV3 validation and store ZIP packaging");
}

await testCursorPluginManifest();
await testMcpServerLive();
await testChromeExtension();
console.log("ALL TESTS PASSED.");
