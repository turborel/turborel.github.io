#!/usr/bin/env node
// The press kit on /brand/: draws a PNG of each SVG in src/assets/brand/ at
// the sizes below, and zips them all into turborel-brand.zip.
// Replace or add an SVG there, list it in src/_data/brand.js, then:
// npm run brand
//
// Like the favicons (scripts/favicons.mjs), Chrome draws each PNG straight
// from the vector at its size, on a transparent background. Needs Google
// Chrome / Chromium (set CHROME=/path/to/chrome if it isn't on the PATH)
// and zip.
import { spawn, execSync, execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import brand from "../src/_data/brand.js";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const dir = path.join(root, "src/assets/brand");
const PORT = 9341;

const chromePath =
  process.env.CHROME ||
  ["google-chrome", "chromium", "chromium-browser"]
    .map((c) => { try { return execSync(`command -v ${c}`, { encoding: "utf8" }).trim(); } catch { return ""; } })
    .find(Boolean);
if (!chromePath) throw new Error("Chrome or Chromium not found; set CHROME=/path/to/chrome");

const profile = mkdtempSync(path.join(tmpdir(), "brand-"));
const chrome = spawn(chromePath, [
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "about:blank",
], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The drawing's proportions, from its viewBox.
function aspect(svg) {
  const [, , w, h] = svg.match(/viewBox="([^"]+)"/)[1].trim().split(/[\s,]+/).map(Number);
  return w / h;
}

try {
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === "page"); } catch {}
    if (!target) await sleep(200);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } else if (m.method) events.forEach((f) => f(m));
  });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const once = (method) => new Promise((r) => { const f = (m) => { if (m.method === method) { events.splice(events.indexOf(f), 1); r(); } }; events.push(f); });

  await send("Page.enable");
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  const written = [];
  for (const group of brand.groups) {
    for (const item of group.items) {
      const svg = readFileSync(path.join(dir, item.file + ".svg"));
      const a = aspect(svg.toString());
      for (const png of item.pngs) {
        const [width, height] = png.width ? [png.width, Math.round(png.width / a)] : [Math.round(png.height * a), png.height];
        await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
        const html = `<!doctype html><style>html,body{margin:0;background:transparent}img{display:block;width:${width}px;height:${height}px}</style><img src="data:image/svg+xml;base64,${svg.toString("base64")}">`;
        const loaded = once("Page.loadEventFired");
        await send("Page.navigate", { url: "data:text/html;base64," + Buffer.from(html).toString("base64") });
        await loaded;
        await sleep(150);
        const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width, height, scale: 1 } });
        writeFileSync(path.join(dir, png.name), Buffer.from(shot.result.data, "base64"));
        written.push(`${png.name} (${width}×${height})`);
      }
    }
  }
  ws.close();

  // The whole kit in one download: every SVG, PNG and extra file, and the
  // usage note.
  rmSync(path.join(dir, brand.zip), { force: true });
  writeFileSync(path.join(profile, "README.txt"), brand.readme + "\n");
  const files = brand.groups.flatMap((g) => g.items.flatMap((i) => [i.file + ".svg", ...i.pngs.map((p) => p.name), ...(i.extra || [])]));
  execFileSync("zip", ["-X", "-q", path.join(dir, brand.zip), ...files], { cwd: dir });
  execFileSync("zip", ["-X", "-q", "-j", path.join(dir, brand.zip), path.join(profile, "README.txt")]);
  console.log("wrote src/assets/brand/: " + written.join(", ") + ", " + brand.zip);
} finally {
  chrome.kill();
  await sleep(200);
  rmSync(profile, { recursive: true, force: true });
}
