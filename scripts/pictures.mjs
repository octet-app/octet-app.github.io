// node scripts/pictures.mjs [states] : takes the page's pictures of Octet again, from public/app.
// Needs Edge or Chrome (BROWSER=path if it isn't found). Each picture is one state x theme x language, at 2x, in public/pics.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";

const browser = [process.env.BROWSER, "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find(p => p && existsSync(p));
if (!browser) throw new Error("No browser found: set BROWSER to Edge or Chrome");
const wait = ms => new Promise(r => setTimeout(r, ms));

// What to do in the app, and how long until it looks finished.
const wired = 'adapters[1].state = "up"; adapters[1].speed = 1e9;';
const states = {
  start: [3, "0"],
  profiles: [8, 'pfApply("1", JSON.parse(localStorage["octet-profiles"])[1].name).then(() => setTimeout(pfOpen, 3500))'],
  clash: [5, 'edit({ address: "10.0.1.50" }, true)'],
  scan: [13, `${wired} scan.portRun = true; go(1).then(() => { showPage("scan"); setTimeout(() => document.querySelector('#scan-grid [data-ip="192.168.50.5"]').click(), 9000); })`],
  port: [9, `${wired} go(1)`],
  speed: [6, "openSpeed(); speedStart(); setTimeout(() => document.activeElement?.blur(), 300)"],
};
const places = th => JSON.stringify([[th ? "บ้าน" : "Home", "192.168.1.50", "255.255.255.0", "192.168.1.1", "1.1.1.1", "8.8.8.8"], [th ? "ออฟฟิศ" : "Office", "10.0.1.60", "255.255.254.0", "10.0.0.1", "10.0.0.1", ""], [th ? "ไซต์งาน" : "Job site", "192.168.88.10", "255.255.255.0", "192.168.88.1", "8.8.8.8", "8.8.4.4"]]
  .map(([name, address, subnet, gateway, dns1, dns2]) => ({ name, cfg: { ipAuto: false, address, subnet, gateway, gwMetric: "", extra: [], gws: [], dnsAuto: false, dns1, dns2 } })));

const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const server = createServer((q, a) => {
  try { const f = normalize(join("public", new URL(q.url, "http://x").pathname)); a.setHeader("content-type", types[extname(f)] ?? "application/octet-stream"); a.end(readFileSync(f)); }
  catch { a.statusCode = 404; a.end(); }
}).listen(0, "127.0.0.1");
await new Promise(r => server.once("listening", r));
const app = `http://127.0.0.1:${server.address().port}/app/index.html?embed`;

const proc = spawn(browser, ["--headless=new", "--remote-debugging-port=9377", "--no-first-run", "--hide-scrollbars", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
  "--disable-backgrounding-occluded-windows", `--user-data-dir=${mkdtempSync(join(tmpdir(), "octet-pics-"))}`, "about:blank"], { stdio: "ignore" });
let v;
for (let i = 0; i < 40 && !v; i++) { await wait(250); v = await fetch("http://127.0.0.1:9377/json/version").then(r => r.json()).catch(() => null); }
const ws = new WebSocket(v.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0;
const on = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) m.error ? on.get(m.id)[1](new Error(m.error.message)) : on.get(m.id)[0](m.result); };
const send = (method, params = {}, sessionId) => new Promise((ok, no) => { on.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params, sessionId })); });

const jobs = (process.argv[2]?.split(",") ?? Object.keys(states)).flatMap(s => ["dark", "light"].flatMap(t => ["th", "en"].map(l => [s, t, l])));
await Promise.all(jobs.map(async ([s, t, l], i) => {
  await wait(i * 150);
  const { browserContextId } = await send("Target.createBrowserContext");   // its own storage
  const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId, width: 520, height: 548 });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const run = async expression => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId); if (r.exceptionDetails) throw new Error(`${s}: ${r.exceptionDetails.exception?.description}`); return r.result.value; };
  await send("Emulation.setDeviceMetricsOverride", { width: 520, height: 548, deviceScaleFactor: 2, mobile: false }, sessionId);
  await send("Emulation.setFocusEmulationEnabled", { enabled: true }, sessionId);
  await send("Page.enable", {}, sessionId);
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage["octet-theme"] = "${t}"; localStorage["octet-lang"] = "${l}"; localStorage["octet-profiles"] = ${JSON.stringify(places(l === "th"))}` }, sessionId);
  await send("Page.navigate", { url: app }, sessionId);
  await wait(1500);
  await run(`(async () => { while (typeof draft === "undefined" || !draft || document.querySelector(".scroll.loading")) await new Promise(r => setTimeout(r, 100)); ${states[s][1]}; return 1; })()`);
  await wait(states[s][0] * 1000);
  if (!await run(`(async () => { const f = [...document.fonts].filter(f => /phosphor/i.test(f.family)); await Promise.all(f.map(x => x.load())); return f.length > 0; })()`)) throw new Error(`${s}: the icon font did not load`);
  const { data } = await send("Page.captureScreenshot", { format: "webp", quality: 88 }, sessionId);
  writeFileSync(`public/pics/${s}-${t}-${l}.webp`, Buffer.from(data, "base64"));
}));
await send("Browser.close").catch(() => {});
proc.kill(); server.close();
console.log(`${jobs.length} pictures`);
process.exit();
