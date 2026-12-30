"use client";

import { useEffect } from "react";
import { asset, LATEST_API } from "@/lib/site.ts";
import { wallpaper, type Theme } from "@/lib/wallpaper.ts";

// Everything that moves. The page itself is plain HTML (app/page.tsx) and reads fine without this: both languages and all the
// pictures are in it, and <html lang data-t> says which show. Here: the two switches, the window at the top, and the five pictures.
// The app in the frames is Octet's own page (public/app) on sample data. It has no API for this, so it is driven by name through
// eval; lib/app.test.ts checks that the names are still there.
export function Live() {
  useEffect(start, []);
  return null;
}

type App = Window & { eval(code: string): any };
const appIn = (f: HTMLIFrameElement) => f.contentWindow as App;
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));
const APP = asset("/app/index.html?embed");
const PICTURES = ["start", "profiles", "clash", "scan", "port", "speed"];

// Three places a technician goes, as the app's saved profiles.
const places = [
  ["บ้าน", "Home", "192.168.1.50", "255.255.255.0", "192.168.1.1", "1.1.1.1", "8.8.8.8"],
  ["ออฟฟิศ", "Office", "10.0.1.60", "255.255.254.0", "10.0.0.1", "10.0.0.1", ""],
  ["ไซต์งาน", "Job site", "192.168.88.10", "255.255.255.0", "192.168.88.1", "8.8.8.8", "8.8.4.4"],
];

let started = false;   // React's development mode runs effects twice
function start() {
  if (started) return;
  started = true;
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const theme = () => root.dataset.t as Theme;
  const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };

  // What the app in the frames reads when it opens.
  const tellApp = () => {
    const th = root.lang === "th";
    save("octet-lang", root.lang);
    save("octet-theme", theme());
    save("octet-profiles", JSON.stringify(places.map(([nameTh, name, address, subnet, gateway, dns1, dns2]) =>
      ({ name: th ? nameTh : name, cfg: { ipAuto: false, address, subnet, gateway, gwMetric: "", extra: [], gws: [], dnsAuto: false, dns1, dns2 } }))));
  };
  tellApp();
  const frames = () => [...document.querySelectorAll("iframe")].filter(f => f.contentWindow && f.src);
  const wall = still ? null : wallpaper(document.querySelector<HTMLElement>(".stage")!, theme);

  // Theme: the system's until the visitor picks one. The next pictures are ready before the page turns over.
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const setTheme = async (to: Theme) => {
    const next = [asset(`/pics/wall-${to}.webp`), ...PICTURES.map(s => asset(`/pics/${s}-${to}-${root.lang}.webp`))];
    await Promise.all(next.map(src => Object.assign(new Image(), { src }).decode().catch(() => {})));
    const go = () => {
      root.dataset.t = to;
      tellApp();
      wall?.draw();
      for (const f of frames()) {
        try { appIn(f).eval(`document.documentElement.dataset.theme = "${to}"; document.querySelector("input[name=theme][value=${to}]").checked = true; segIndex("theme")`); }
        catch { /* still loading: it reads the saved theme */ }
      }
    };
    if (document.startViewTransition && !still) document.startViewTransition(go); else go();
  };
  document.getElementById("theme")!.onclick = () => {
    const to = theme() === "dark" ? "light" : "dark";
    save("site-theme", to);
    setTheme(to);
  };
  dark.addEventListener("change", () => {
    let mine = null;
    try { mine = localStorage.getItem("site-theme"); } catch {}
    if (!mine) setTheme(dark.matches ? "dark" : "light");
  });

  document.getElementById("lang")!.onclick = () => {
    root.lang = root.lang === "th" ? "en" : "th";
    save("lang", root.lang);
    tellApp();
    for (const f of frames()) f.contentWindow!.postMessage({ lang: root.lang }, location.origin);
  };

  // On a Mac its download comes first; the head script did that with CSS, this makes Tab agree.
  if (root.dataset.mac !== undefined) document.querySelectorAll(".gets").forEach(g => g.prepend(g.querySelector(".mac")!));
  // The build wrote the version as of the last deploy; a newer release shows without one.
  fetch(LATEST_API).then(r => r.ok ? r.json() : null).then(j => {
    if (j?.tag_name) document.querySelectorAll("[data-version]").forEach(e => { e.textContent = j.tag_name.replace(/^v/, ""); });
  }).catch(() => {});

  hero(document.querySelector<HTMLElement>(".live")!, still, () => wall?.unfold());
  // Phones and reduced motion keep the still pictures.
  if (!still && matchMedia("(min-width: 861px)").matches) document.querySelectorAll<HTMLElement>(".frame").forEach(picture);
}

// The window at the top is for the visitor. Until they touch it, it picks home, then the office, once.
function hero(live: HTMLElement, still: boolean, changed: () => void) {
  const frame = live.querySelector("iframe")!;
  let touched = still;
  addEventListener("message", async e => {
    if (e.source !== frame.contentWindow) return;
    if (e.data?.changed) changed();
    if (!e.data?.ready) return;
    const app = appIn(frame);
    for (const type of ["pointerdown", "keydown"]) frame.contentDocument!.addEventListener(type, () => { touched = true; }, true);
    // Say when an address really changed, and give a sample device a few open ports instead of all of them.
    app.eval(`adapters.forEach(a => { let c = a.cfg; Object.defineProperty(a, "cfg", { enumerable: true, get: () => c, set: x => { c = x; parent.postMessage({ changed: true }, location.origin); } }); }); scan.portRun = true`);
    live.classList.add("on");
    if (touched) return;
    await new Promise<void>(r => {
      const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { io.disconnect(); r(); } }, { threshold: 0.45 });
      io.observe(live);
    });
    await pause(900);
    for (const p of [places[0], places[1]]) {
      if (touched) return;
      app.eval(`pfApply("1", ${JSON.stringify(p[document.documentElement.lang === "th" ? 0 : 1])})`);
      await pause(4200);
    }
    touched = true;
  });
  frame.src = APP;
}

// One picture's script: what a hand does in the app, once, when the picture comes into view.
type Steps = { app(code: string): any; near(): void; wait(ms: number): Promise<void>; until(code: string, max: number): Promise<void>; press(selector: string): Promise<void> };
const wired = 'adapters[1].state = "up"; adapters[1].speed = 1e9;';
const plays: Record<string, { set?: string; run(s: Steps): Promise<void> }> = {
  profiles: { async run(s) {
    await s.wait(700); s.near(); await s.press("#pf-sel");
    await s.wait(700); await s.press("#pf-list .pfrow:nth-of-type(3) .pick");
    await s.wait(500); s.app('$("apply").click()');
  } },
  clash: { set: 'edit({ address: "10.0.1.50" })', async run(s) { await s.wait(600); await s.press("#apply"); s.near(); } },
  scan: { set: `${wired} go(1)`, async run(s) {
    await s.wait(500); await s.press("[data-page=scan]"); s.near();
    await s.until('document.querySelectorAll("#scan-grid .used").length > 5 && !$("scan-grid").classList.contains("run")', 20000);
    s.app("scan.portRun = true"); await s.press('#scan-grid [data-ip="192.168.50.5"]');
    await s.wait(5000); s.app("scanMenu(null)");
  } },
  port: { set: wired, async run(s) { await s.wait(500); s.app("go(1)"); await s.wait(900); s.near(); } },
  speed: { async run(s) { await s.wait(500); await s.press("#open-speed"); await s.wait(500); s.near(); s.app("speedStart()"); } },
};

// inert keeps Tab out of a picture, but the app inside still focuses things by itself, which would take the keyboard from the page.
const QUIET = `HTMLElement.prototype.focus = () => {};
HTMLDialogElement.prototype.showModal = (open => function () {
  const was = parent.document.activeElement; open.call(this);
  if (parent.document.activeElement !== was) { document.activeElement?.blur(); parent.focus(); was?.focus({ preventScroll: true }); }
})(HTMLDialogElement.prototype.showModal);`;
const HAND = '<svg class="hand" viewBox="0 0 26 26" aria-hidden="true"><path d="M4 2.500v18l4.900-4.500 3.100 7 3.300-1.450-3.100-6.900h6.600z"/></svg>';

// Near the screen, the real app loads over the still picture and starts from the whole window; in view, its script runs.
// Far away it goes back to the still, so only the pictures around the reader are alive.
function picture(box: HTMLElement) {
  const win = box.querySelector<HTMLElement>(".win")!, play = plays[box.dataset.s!];
  let f: HTMLIFrameElement | null = null, seen = false, ready = false, ran = false, turn = 0;

  const run = async () => {
    if (!ready || !seen || ran || !f) return;
    ran = true;
    const me = ++turn, view = appIn(f), hand = win.querySelector<SVGElement>(".hand")!;
    const hold = () => { if (me !== turn) throw null; };   // the picture was closed on the way
    const app = (code: string) => { hold(); return view.eval(code); };
    const wait = async (ms: number) => { await pause(ms); hold(); };
    try {
      await play.run({
        app, wait,
        near: () => box.classList.remove("wide"),
        until: async (code, max) => { for (let n = 0; !app(code) && n < max; n += 150) await wait(150); },
        press: async selector => {
          const q = `document.querySelector(${JSON.stringify(selector)})`;
          const [x, y] = app(`(() => { const r = ${q}.getBoundingClientRect(); return [r.left + Math.min(r.width / 2, 90), r.top + r.height / 2]; })()`);
          hand.classList.add("up");
          hand.style.translate = `${x}px ${y}px`;
          await wait(950);
          hand.classList.add("down");
          await wait(130);
          hand.classList.remove("down");
          app(`${q}.click()`);
        },
      });
      await wait(900);
      hand.classList.remove("up");
    } catch (e) { if (e) console.error(e); }
  };
  const open = () => {
    f = Object.assign(document.createElement("iframe"), { title: "", inert: true });
    win.append(f);
    win.insertAdjacentHTML("beforeend", HAND);
    f.src = APP;
  };
  const shut = () => {
    turn++;
    ready = ran = false;
    box.classList.add("cut");
    box.classList.remove("on", "wide");
    f!.remove();
    win.querySelector(".hand")!.remove();
    f = null;
  };

  addEventListener("message", async e => {
    if (!f || e.source !== f.contentWindow || !e.data?.ready) return;
    const mine = f;
    appIn(f).eval(QUIET + (play.set ?? ""));
    await pause(400);
    if (f !== mine) return;
    box.classList.add("cut", "wide", "on");
    void box.offsetWidth;   // jump to the whole window, then move from there
    box.classList.remove("cut");
    ready = true;
    run();
  });
  new IntersectionObserver(([x]) => { if (x.isIntersecting && !f) open(); else if (!x.isIntersecting && f) shut(); }, { rootMargin: "60% 0px" }).observe(box);
  new IntersectionObserver(([x]) => { seen = x.isIntersecting; run(); }, { threshold: 0.7 }).observe(box);
}
